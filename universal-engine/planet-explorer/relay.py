"""Ephemeral, invite-only presence relay for Planet Explorer."""
import argparse
import asyncio
import json
import re
import secrets
import time
from pathlib import Path
from aiohttp import web, WSMsgType

ROOT = Path(__file__).resolve().parent.parent
rooms = {}


def valid(p):
    return (isinstance(p, dict) and
            all(type(p.get(k)) in (int, float) and abs(p[k]) <= limit
                for k, limit in dict(x=10000, z=10000, y=100000, yaw=100000).items()) and
            all(isinstance(p.get(k), str) and len(p[k]) <= 96
                for k in ('zone', 'model', 'outfit')) and
            p.get('motion') in ('idle', 'walk', 'run', 'Seated', 'wave', 'mine'))


async def broadcast(room):
    data = json.dumps(list(room.values()), ensure_ascii=True)
    async def send(ws):
        try:
            await asyncio.wait_for(ws.send_str(data), 2)
        except (ConnectionError, asyncio.TimeoutError):
            await ws.close()
    await asyncio.gather(*(send(ws) for ws in list(room)))


async def play(request):
    if request.headers.get('Origin') not in (None, str(request.url.origin())):
        raise web.HTTPForbidden()
    ws = web.WebSocketResponse(max_msg_size=2048, heartbeat=15)
    await ws.prepare(request)
    code = request.query.get('room', '')
    if not code:
        if len(rooms) >= 100:
            return await reject(ws, '満室です')
        code = secrets.token_hex(6).upper()
        rooms[code] = {}
    room = rooms.get(code)
    if room is None or len(room) >= 8:
        return await reject(ws, '部屋がないか満員です')
    slot = min(set(range(1, 9)) - {m['id'] for m in room.values()})
    name = re.sub(r'[^\wー ・-]', '', request.query.get('name', ''))[:12].strip()
    member = room[ws] = dict(id=slot, name=name or f'隊員{slot}', pose=None, signal=None)
    last = signal_time = 0
    try:
        await ws.send_json(dict(room=code, id=slot))
        async for msg in ws:
            if msg.type != WSMsgType.TEXT:
                break
            now = time.monotonic()
            if now-last < .065:
                continue
            last = now
            try:
                packet = json.loads(msg.data)
            except (ValueError, RecursionError):
                break
            if not isinstance(packet, dict):
                break
            pose = packet.get('pose')
            if pose is not None and not valid(pose):
                break
            if pose and pose['zone'].startswith('ground:') and (abs(pose['x'])>90 or abs(pose['z'])>360):
                break
            member['pose'] = {k:pose[k] for k in ('zone','model','outfit','motion','x','y','z','yaw')} if pose else None
            signal = packet.get('signal')
            if type(signal) is int and 0 <= signal < 4 and now-signal_time > 1:
                member['signal'] = signal
                signal_time = now
            if now-signal_time > 4:
                member['signal'] = None
    finally:
        room.pop(ws, None)
        if not room:
            rooms.pop(code, None)
    return ws


async def reject(ws, reason):
    await ws.send_json(dict(error=reason))
    await ws.close()
    return ws


async def asset(request):
    if not request.match_info["file"]:
        raise web.HTTPFound("/planet-explorer/index.html")
    path = (ROOT / (request.match_info['file'] or 'planet-explorer/index.html')).resolve()
    if not path.is_relative_to(ROOT) or path.suffix.lower() not in {
        '.html','.css','.mjs','.js','.png','.jpg','.webp','.svg','.json',
        '.glb','.gz','.bin','.wasm','.mp3','.wav','.ogg','.woff2','.ico'
    } or not path.is_file():
        raise web.HTTPNotFound()
    return web.FileResponse(path)


async def snapshots(server):
    async def loop():
        active = {}
        while True:
            await asyncio.sleep(.12)
            active = {k:t for k,t in active.items() if not t.done()}
            for code, room in rooms.items():
                if code not in active:
                    active[code] = asyncio.create_task(broadcast(room))
    task = asyncio.create_task(loop())
    yield
    task.cancel()
    await asyncio.gather(task, return_exceptions=True)


def app():
    server = web.Application()
    server.cleanup_ctx.append(snapshots)
    server.router.add_get('/crew', play)
    server.router.add_get('/{file:.*}', asset)
    return server


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--port', type=int, default=9876)
    args = parser.parse_args()
    web.run_app(app(), host=args.host, port=args.port)
