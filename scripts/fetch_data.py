"""Optional data maintainer utility. Use an empty path, then run compile_data.py."""
import argparse
import hashlib
import json
from pathlib import Path
from urllib.request import Request, urlopen

HSK = {
    '1': '0087ad8e660e09f78aa343b0481e90ff24e6a17d',
    '2': '8b6c56c0b1229f15286f83bd5f03437c7166e3b9',
    '3': '9f590c26c9c3c48e57009f5a64c8b293379e5546',
    '4': '934a21cfc4111609ed2d3cf16e88ebf86f5e07bd',
    '5': 'dea842faebc08e03ac8be6ea9ba58bc5c91848e3',
    '6': '80c217bab05a610ed52aaeb61c57ac3187ed5b44',
    '7-9': '20d1acc2cce40604cb5d9e5d97cc45d0aea1d733',
}


def fetch(repo, sha):
    url = f'https://api.github.com/repos/{repo}/git/blobs/{sha}'
    req = Request(url, headers={'Accept': 'application/vnd.github.raw+json', 'User-Agent': 'Project-Hanzi'})
    with urlopen(req, timeout=120) as response:
        buf = response.read(50_000_000)
    if hashlib.sha1(f'blob {len(buf)}\0'.encode()+buf).hexdigest() != sha:
        raise ValueError(f'Git blob mismatch in {repo}')
    return buf


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('directory', type=Path)
    target = parser.parse_args().directory
    target.mkdir(parents=True, exist_ok=True)
    if any(target.iterdir()):
        raise SystemExit("Use a fresh directory for the upstream data.")
    for filename, repo, sha in [
        ('d1.txt', 'krmanik/cedict-json', 'f63fc2596eaa928ffff8a451b4b222b31b299b11'),
        ('meta.txt', 'skishore/makemeahanzi', '55c9492d36590079e1e851f98b3c46bc8733f91e'),
        ('g1.txt', 'skishore/makemeahanzi', 'ef25a9208f7c4daf942d6f12be0a0f85075d140a'),
        ('frequency.txt', 'hermitdave/FrequencyWords', '8ca5b62558f5e507e45ef7e56b5a95bbaae0bb39'),
    ]:
        data = fetch(repo, sha)
        if filename == 'frequency.txt':
            data = b'\n'.join(data.splitlines()[:18000])
        (target/filename).write_bytes(data)
    for level, sha in HSK.items():
        data = json.loads(fetch('marpalo/hsk-vocabulary-dataset', sha))
        items = [[w['word'],
                  [[r['pinyin'], r['pinyin_num'], r['pos'], r['meanings']] for r in w['official_definitions']],
                  [[r['pinyin'], r['pinyin_num'], r['meanings']] for r in w['full_definitions']],
                  w['id']] for w in data['items']]
        (target/f'hsk{level}.json').write_text(json.dumps(items, ensure_ascii=False), encoding='utf-8')
    (target/'NOTICE.md').write_text((Path(__file__).resolve().parents[1]/'licenses/HSK-Notice.md').read_text())


if __name__ == '__main__':
    main()
