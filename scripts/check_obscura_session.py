"""Native release smoke only. Production browser access stays in Agent."""
from __future__ import annotations

import json
from pathlib import Path
import platform
import subprocess
import tempfile
import threading

from install_obscura import VERSION, install_obscura


def check_session(binary: Path) -> None:
    with subprocess.Popen([str(binary), 'mcp'], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          stderr=subprocess.DEVNULL, text=True, encoding='utf-8') as process:
        timer = threading.Timer(75, process.kill)
        timer.start()
        try:
            def rpc(identifier, method, **params):
                request = {'jsonrpc': '2.0', 'method': method, 'params': params}
                if identifier is not None:
                    request['id'] = identifier
                process.stdin.write(json.dumps(request) + '\n')
                process.stdin.flush()
                if identifier is None:
                    return None
                while True:
                    line = process.stdout.readline(1_000_001)
                    if not line or len(line) > 1_000_000:
                        raise RuntimeError('Obscura closed or exceeded the response limit')
                    response = json.loads(line)
                    if 'id' in response:
                        break
                if response['id'] != identifier or 'error' in response or response['result'].get('isError'):
                    raise RuntimeError(f'Obscura request {identifier} failed')
                return response['result']

            rpc(1, 'initialize', protocolVersion='2024-11-05', capabilities={},
                clientInfo={'name': 'NotX', 'version': '1.0'})
            rpc(None, 'notifications/initialized')
            names = {item['name'] for item in rpc(2, 'tools/list')['tools']}
            required = {'browser_' + name for name in ('navigate', 'snapshot', 'wait_for', 'click',
                                                        'fill', 'type', 'press_key', 'close')}
            if not required <= names:
                raise RuntimeError('Required Obscura tools missing')
            rpc(3, 'tools/call', name='browser_navigate', arguments={'url': 'https://example.com'})
            snapshot = rpc(4, 'tools/call', name='browser_snapshot', arguments={'max_chars': 4000})
            if not any('Example Domain' in block.get('text', '') for block in snapshot['content']):
                raise RuntimeError('Public page was not observed')
            rpc(5, 'tools/call', name='browser_close', arguments={})
            process.stdin.close()
            if process.wait(timeout=10) != 0:
                raise RuntimeError('Obscura did not shut down cleanly')
        finally:
            timer.cancel()
            if process.poll() is None:
                process.kill()
                process.wait(timeout=10)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as temp:
        binary = install_obscura(install_dir=Path(temp) / 'engine')
        version = subprocess.check_output([str(binary), '--version'], timeout=10, text=True)
        if version.split() != ['obscura', VERSION]:
            raise RuntimeError('Unexpected Obscura version')
        check_session(binary)
        print(platform.system(), platform.machine(), VERSION, 'native MCP session and shutdown passed')
