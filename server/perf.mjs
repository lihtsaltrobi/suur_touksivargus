// B1578: the server's own numbers, one log line ('perf') every `every` ms (10 minutes, or PERF_EVERY): memory (RSS,
// heap, outside the heap), how late the event loop runs its timers and messages (p50, p95, p99, max since the last
// line), the open connections and the uptime. A leak shows as RSS growing line after line (tools/perf-rules.mjs
// growth); tools/perf.mjs reads these lines from the server it starts. No names, addresses or message bodies.
import {monitorEventLoopDelay} from 'node:perf_hooks'

const mb=n=>Math.round(n/1048576)
// The histogram holds each sampling interval whole: the delay is what goes past `resolution` (on Windows the timers'
// own 15.6 ms steps show in it too).
const resolution=20,ms=n=>Number.isFinite(n)?Math.max(0,Math.round(n/1e4-resolution*100)/100):0 // ns to ms
export function serverPerf({conns,log,every=Number(process.env.PERF_EVERY)||600000}){
  const lag=monitorEventLoopDelay({resolution});lag.enable()
  const snap=()=>{
    const m=process.memoryUsage()
    return {rss:mb(m.rss),heap:mb(m.heapUsed),ext:mb(m.external),lag:{p50:ms(lag.percentile(50)),p95:ms(lag.percentile(95)),p99:ms(lag.percentile(99)),max:ms(lag.max)},conns:conns(),up:Math.round(process.uptime())}
  }
  const timer=setInterval(()=>{log('info','perf',snap());lag.reset()},every);timer.unref()
  return {snap,stop(){clearInterval(timer);lag.disable()}}
}
