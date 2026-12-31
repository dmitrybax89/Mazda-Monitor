-- Read only fixed SMDB namespaces. Neither user input nor sensor data becomes code.
local runner=assert(package.loaded.process)
local names={
    current='vdm_vdt_current_data',pid='vdm_vdt_pid_data',trip='vdm',
    history='vdm_vdt_history_data',summary='vdm_history_data',
    lamps='vdm_vdt_warninglamp_data',service='vwm',odr='vdm_vdt_odr_data'
}
-- Bound every row before it reaches the host's 64 KiB process limit.
-- Keep the reader exit status across the pipeline.
local cmd=[[
export LD_LIBRARY_PATH=/jci/lib:/usr/lib:/lib
{ /jci/smdb/smdb-read -v -n "$1"; echo "RESULT=$?"; } | awk '{print substr($0,1,150)}'
]]
return function()
    return {request=function(op,args)
        assert(names[op] and type(args)=='table' and not next(args),'Bad query')
        local r=runner.run('/bin/sh',{'-c',cmd,'monitor',names[op]},nil,nil,3)
        assert(r and r.started and r.exitCode==0 and not r.signal and not r.stdoutTruncated
            and r.stdout:match('RESULT=0%s*$'),'Read failed')
        local values={}
        for line in r.stdout:gmatch('[^\r\n]+') do
            local key,kind,size,val=line:match('^([%w_%-]+)%s+%((%w+),%s*(%d+)%):%s*(.*)$')
            if key and (kind=='int' or kind=='binary' or kind=='string') then
                values[key]={kind,tonumber(size),(val:sub(1,64):gsub('[^ -~]','?'))}
            end
        end
        assert(next(values),'No fields')
        return {group=op,values=values}
    end}
end
