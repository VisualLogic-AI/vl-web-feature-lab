"""Compare the captured browser evidence with independently published CPython source."""
import json
import re
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen

root = Path(__file__).resolve().parents[1]
def load(name):
    return json.loads((root / 'examples' / name).read_text())
rev = 'b703b2c5e704341d61e367b9b940b77ed11dded0'
base = f'https://raw.githubusercontent.com/python/cpython/{rev}/Doc/'
def source(path):
    with urlopen(base + path, timeout=20) as response:
        return response.read().decode()
nav = load('python-docs.json')['facts']['observation']
search = load('python-search.json')['facts']['observation']
chapters = re.findall(r'^   ([\w-]+)\.rst$', source('tutorial/index.rst'), re.M)
start = Path(urlsplit(nav['before']).path).stem
following = chapters[chapters.index(start) + 1]
chapter = source(f'tutorial/{following}.rst')
title = re.search(r'\*{5,}\n([^\n]+)\n\*{5,}', chapter).group(1)
module_doc = source('library/zipfile.rst')
links = search['matchingLinks']
def landed(anchor):
    return any(urlsplit(link['href']).path.endswith('/library/zipfile.html') and urlsplit(link['href']).fragment == anchor for link in links)
checks = {
    'Next chapter matches toctree': Path(urlsplit(nav['after']).path).stem == following,
    'Destination title matches chapter source': title in nav['afterTitle'],
    'Search finds the documented zipfile module': '.. module:: zipfile' in module_doc and landed('module-zipfile'),
    'Search finds the documented ZipFile class': bool(re.search(r'\.\. class:: (?:zipfile\.)?ZipFile\(',module_doc)) and landed('zipfile.ZipFile')
}
runs = [load(f)['result']['status'] for f in ['python-docs.json','python-search.json','hacker-news.json']]
print(json.dumps({'reference':rev,'sources':[base+p for p in ('tutorial/index.rst',f'tutorial/{following}.rst','library/zipfile.rst')],'checks':checks,'agreement':sum(checks.values())/len(checks),'taskCoverage':runs.count('observed')/len(runs),'taskStatuses':runs},indent=2))
