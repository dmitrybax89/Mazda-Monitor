-- Fixed, read-only operations. Keep full catalog reads in the original service.
local process=assert(package.loaded.process)
local original=require('original')
local media=require('media')
local function stamp()
    local f=io.open('/proc/uptime','r')
    if not f then return end
    local t=f:read('*n')
    f:close()
    return t
end
local env='export LD_LIBRARY_PATH=/jci/lib:/usr/lib:/lib\n'
local compact=env..[[
{ /jci/smdb/smdb-read -v -n vdm_vdt_current_data; echo "RESULT=$?"; } |
awk '$1 ~ /^(VehicleSpeed|EngineSpeed|BrkLevel|BrakePressure|FrontWiper_Relay_OutputStatus|AccelPedalPosition|TransmissionGearPosition|TransmChangeLeverPosition|Headlight_OutputControl|Headlight_HiBeam_OutputStatus|TNS_Lamp_OutputStatus|FrontFogLight_OutputControl|EngClnt_Te_Actl|DR_IntakeAirTemp|Out-CarTemperature|FuelGaugePosition|Battery_StateOfCharge|BrkFrsLvl)$/ || /^RESULT=/ {print substr($0,1,150)}'
]]
-- Fast uses a single exec. Only allowlisted numeric fields cross the GUI bridge.
local direct=env..'exec /jci/smdb/smdb-read -v -n vdm_vdt_current_data'
local allowed={
    ['VehicleSpeed']=true,
    ['EngineSpeed']=true,
    ['BrkLevel']=true,
    ['BrakePressure']=true,
    ['FrontWiper_Relay_OutputStatus']=true,
    ['AccelPedalPosition']=true,
    ['TransmissionGearPosition']=true,
    ['TransmChangeLeverPosition']=true,
    ['Headlight_OutputControl']=true,
    ['Headlight_HiBeam_OutputStatus']=true,
    ['TNS_Lamp_OutputStatus']=true,
    ['FrontFogLight_OutputControl']=true,
    ['EngClnt_Te_Actl']=true,
    ['DR_IntakeAirTemp']=true,
    ['Out-CarTemperature']=true,
    ['FuelGaugePosition']=true,
    ['Battery_StateOfCharge']=true,
    ['BrkFrsLvl']=true
}
local filtered=false
local function sample(op)
    local pipe=op=='compact' or filtered
    local r=process.run('/bin/sh',{'-c',pipe and compact or direct},nil,nil,2)
    -- Use the bounded pipeline on subsequent requests if the host caps output.
    if r and r.stdoutTruncated then filtered=true end
    assert(r and r.started and r.exitCode==0 and not r.signal and not r.stdoutTruncated
        and (not pipe or r.stdout:match('RESULT=0%s*$')),'Read failed')
    local values={}
    for line in r.stdout:gmatch('[^\r\n]+') do
        local k,n,v=line:match('^([%w_%-]+)%s+%(int,%s*(%d+)%):%s*([%-]?%d+)%s*$')
        if allowed[k] then values[k]={'int',tonumber(n),v} end
    end
    assert(values.VehicleSpeed and values.EngineSpeed,'Incomplete read')
    return {group=op,values=values}
end
return function(context)
    local full=original(context)
    local listener=media(stamp)
    return {tick=function() pcall(listener.tick) end,
        close=function() pcall(listener.close) end,
        request=function(op,args)
        local listen=type(args)=='table' and args.listen==true
        local known=listen and args.known
        if listen then
            assert((op=='current' or op=='compact' or op=='fast'),'Bad overview request')
            for key in pairs(args) do
                assert(key=='listen' or key=='known','Unexpected argument')
            end
            assert(known==nil or (type(known)=='string' and #known<=40
                and known:match('^%d+:%d+$')),'Invalid media token')
            args={}
        end
        assert(type(args)=='table' and not next(args),'Unexpected arguments')
        local t=stamp()
        local out
        if op=='compact' or op=='fast' then out=sample(op)
        else out=full.request(op,args) end
        local done=stamp()
        if done and t and done>=t then out.serviceMs=math.floor((done-t)*1000+0.5) end
        if listen then
            if os and os.date then
                local valid,t=pcall(os.date,'*t')
                if valid and type(t)=='table' and t.year and t.year>=2016 and t.year<2100 then
                    out.localTime={t.hour,t.min,t.sec}
                end
            end
            local ok,track,token=pcall(listener.latest)
            if ok and track then
                out.trackToken=token
                if not token or token~=known then out.track=track end
            else
                out.track=false
            end
        end
        return out
    end}
end
