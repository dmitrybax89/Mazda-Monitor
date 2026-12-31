-- Read metadata only from an already running CarPlay owner. No phone access.
local p=require('posix')
local command=[[
bus=unix:path=/tmp/dbus_hmi_socket
reply=$(dbus-send --address="$bus" --print-reply --reply-timeout=250 --dest=org.freedesktop.DBus /org/freedesktop/DBus org.freedesktop.DBus.GetNameOwner string:com.jci.carplay) || exit 1
owner=$(printf '%s\n' "$reply" | awk '$1=="string" {gsub(/"/,"",$2); if ($2 ~ /^:[0-9]+\.[0-9]+$/) print $2}')
[ -n "$owner" ] || exit 1
exec dbus-send --address="$bus" --print-reply --reply-timeout=400 --dest="$owner" /com/jci/carplay com.jci.carplay.GetNowPlayingInfo
]]
local monitor=[[
exec timeout -t 120 dbus-monitor --address unix:path=/tmp/dbus_hmi_socket \
"type='signal',sender='com.jci.carplay',path='/com/jci/carplay',interface='com.jci.carplay',member='UpdateNowPlayingInfoSignal'" \
"type='signal',sender='com.jci.carplay',path='/com/jci/carplay',interface='com.jci.carplay',member='SessionDeactiveSignal'"
]]

-- The v74 service host serializes requests. Fork only from its post-response
-- tick. Keep data in anonymous pipes, never on USB or in a persistent file.
local function spawn(cmd)
    local rd,wr=p.pipe()
    if not rd then return end
    if not p.fcntl(rd,p.F_SETFD,1) then p.close(rd);p.close(wr);return end
    local pid=p.fork()
    if pid==0 then
        pcall(function()
            p.close(rd)
            assert(p.setpid('p',0,0))
            local dev=assert(p.open('/dev/null',{'rdwr'}))
            assert(p.dup2(dev,0));assert(p.dup2(dev,2));assert(p.dup2(wr,1))
            p.close(dev);p.close(wr)
            p.exec('/bin/sh','-c',cmd)
        end)
        p._exit(127)
    end
    p.close(wr)
    if not pid then p.close(rd);return end
    return {fd=rd,pid=pid,buf='',fields={}}
end

local function stop(job)
    if not job or job.stopped then return end
    job.stopped=true
    p.close(job.fd)
    -- Target our own process group only. The child may still be starting.
    if not p.kill(-job.pid,p.SIGKILL) then p.kill(job.pid,p.SIGKILL) end
end

local function candidate(fields,current)
    if #fields~=5 or not fields[3]:match('%S') or #fields[3]>512 or #fields[4]>512 then return false end
    if current and current.title==fields[3] and current.artist==fields[4] then return current end
    return {title=fields[3],artist=fields[4]}
end

return function(clock)
    local jobs,lease,nextMonitor,nextQuery={},0,0,0
    local current,expires,revision=false,0,0
    local token,sequence=nil,0
    local function publish(value,now)
        -- Even a duplicate signal supersedes an older getter.
        revision=revision+1
        expires=now+8
        nextQuery=now+(value and 5 or 10)
        if value==current then return end
        current=value
        token=nil
        if value then
            sequence=sequence+1
            token=math.floor(now*100)..':'..sequence
        end
    end
    local function consume(job,line,now)
        if line:match('^signal ') then
            job.fields={}
            job.active=line:match('member=UpdateNowPlayingInfoSignal%s*$')
            if line:match('member=SessionDeactiveSignal%s*$') then publish(false,now) end
        elseif job.active or job.query then
            local value=line:match('^%s*string%s+"(.*)"%s*$')
            if value and #job.fields<6 then
                table.insert(job.fields,value)
                if job.active and #job.fields==5 then
                    publish(candidate(job.fields,current),now)
                    job.active=false
                end
            end
            if job.query then job.code=line:match('^%s*uint32%s+(%d+)%s*$') or job.code end
        end
    end
    local function service(name,job,now)
        if not job.stopped then
            local events={[job.fd]={events={IN=true}}}
            local count=p.poll(events,0)
            if count and count>0 then
                local chunk=p.read(job.fd,8192)
                if chunk and chunk~='' then
                    job.buf=job.buf..chunk
                    local start=1
                    while true do
                        local lineEnd=job.buf:find('\n',start,true)
                        if not lineEnd then break end
                        consume(job,job.buf:sub(start,lineEnd-1),now)
                        start=lineEnd+1
                    end
                    job.buf=job.buf:sub(start)
                    if #job.buf>4096 then stop(job) end
                elseif chunk=='' then
                    job.eof=true
                end
            end
            if job.query and now>=job.deadline and not job.eof then stop(job) end
        end
        if job.query and not job.eof and not job.stopped then return end
        local pid,reason,status=p.wait(job.pid,p.WNOHANG or 1)
        if pid==job.pid or (not pid and status~=4) then
            if not job.stopped then p.close(job.fd) end
            jobs[name]=nil
            if job.query and not job.stopped and job.revision==revision and reason=='exited' and status==0 then
                publish(job.code=='0' and candidate(job.fields,current) or false,now)
            end
        end
    end
    local function close()
        lease=0
        current=false
        token=nil
        for _,job in pairs(jobs) do stop(job) end
    end
    local function tick()
        if lease==0 and not next(jobs) then return end
        local now=clock() or 0
        if now<=0 or now>=lease then close() end
        for name,job in pairs(jobs) do service(name,job,now) end
        if lease==0 then return end
        if not jobs.events and now>=nextMonitor then
            nextMonitor=now+15
            jobs.events=spawn(monitor)
        end
        if not jobs.getter and now>=nextQuery then
            nextQuery=now+5
            local job=spawn(command)
            if job then
                job.query=true;job.deadline=now+2;job.revision=revision
                jobs.getter=job
            end
        end
    end
    local function latest()
        local now=clock()
        if not now then return false end
        if now>=lease then close();nextQuery=0;nextMonitor=0 end
        lease=now+3
        if now<expires then return current,token end
        return false
    end
    return {latest=latest,tick=tick,close=close}
end
