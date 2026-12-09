#!/usr/bin/env python3
"""Import official listings and gallery media. Requires beautifulsoup4 and curl."""
import hashlib
import json
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
SOURCE = 'https://bonnerweihnachtsmarkt.de/haendlersuche/?cn-s=&cn-cat=6'
RAW = ROOT / 'data/source'
MEDIA = ROOT / 'public/images/stands'


def fetch(url, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['curl', '-L', '--fail', '--silent', '--show-error',
                    '--retry', '2', '--max-time', '90', url, '-o', str(path)], check=True)


def text(node, selector=None):
    node = node.select_one(selector) if selector else node
    return node.get_text(' ', strip=True) if node else None


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def image_record(img, base, kind):
    urls = []
    for attr in ('src', 'data-src', 'data-lazy-src'):
        if img.get(attr) and not img[attr].startswith('data:'):
            urls.append(urljoin(base, img[attr]))
    for attr in ('srcset', 'data-srcset', 'data-lazy-srcset'):
        for part in img.get(attr, '').split(','):
            if part.strip():
                urls.append(urljoin(base, part.strip().split()[0]))
    anchor = img.find_parent('a')
    original = None
    if anchor and re.search(r'\.(jpe?g|png|webp|gif)(\?|$)', anchor.get('href', ''), re.I):
        original = urljoin(base, anchor['href'])
        urls.insert(0, original)
    urls = list(dict.fromkeys(urls))
    if not urls:
        return None
    item = img.find_parent(class_='et_pb_gallery_item') or img.find_parent('figure')
    return {'kind': kind, 'sourcePage': base, 'sourceUrl': original or urls[0],
            'alt': img.get('alt'), 'title': img.get('title'),
            'caption': text(item, '.et_pb_gallery_caption, figcaption') if item else None,
            'galleryTitle': text(item, '.et_pb_gallery_title') if item else None,
            'attributes': dict(img.attrs), 'variants': [{'sourceUrl': u} for u in urls]}


def main():
    RAW.mkdir(parents=True, exist_ok=True)
    fetch(SOURCE, RAW / 'listings.html')
    soup = BeautifulSoup((RAW / 'listings.html').read_text(), 'html.parser')
    rows = soup.select('#cn-list-body [data-entry-id]')
    assert rows, 'No listings found; source markup may have changed'
    # Fail rather than silently importing only the first results page.
    assert not soup.select('#cn-page-nav a:not(.disabled)'), 'Pagination detected; add pagination support'
    categories = {o.get('value'): text(o) for o in soup.select('select[name="cn-cat"] option')}
    stands = []
    galleries = {}
    for row in rows:
        slug = row['data-entry-slug']
        addresses = []
        for adr in row.select('.adr'):
            addresses.append({'label': text(adr, '.address-name'),
                              'streetAddress': [text(n) for n in adr.select('.street-address')],
                              'locality': text(adr, '.locality'), 'postalCode': text(adr, '.postal-code'),
                              'region': text(adr, '.region'), 'country': text(adr, '.country-name'),
                              'type': text(adr, '.type')})
        links = [{'label': text(n, '.link-name'), 'text': text(n, 'a'),
                  'url': urljoin(SOURCE, n.select_one('a')['href'])} for n in row.select('.cn-link') if n.select_one('a')]
        gallery_urls = [n['url'] for n in links if n['label'] == 'Galerie' or 'Bilder anschauen' in (n['text'] or '')]
        bio = row.select_one('.cn-biography')
        location = next((a for a in addresses if a['label'] == 'Standort & Nummer'), None)
        stand = {'id': slug, 'sourceId': row['data-entry-id'], 'name': text(row, 'h3 .fn'),
                 'sourceUrl': SOURCE + '#' + slug, 'entryType': row.get('data-entry-type'),
                 'sourceClasses': row.get('class'), 'organizationUnit': text(row, '.organization-unit'),
                 'contact': {'givenName': text(row, '.contact-given-name'), 'familyName': text(row, '.contact-family-name')},
                 'location': {'area': location['streetAddress'][0] if location else None,
                              'standNumber': location['streetAddress'][1] if location and len(location['streetAddress']) > 1 else None},
                 'addresses': addresses,
                 'phones': [{'label': text(n, '.phone-name'), 'value': text(n, '.value'), 'type': text(n, '.type'), 'preferred': 'cn-preferred' in n.get('class', [])} for n in row.select('.cn-phone-number')],
                 'emails': [{'label': text(n, '.email-name'), 'value': text(n, '.value'), 'href': n.select_one('a')['href']} for n in row.select('.cn-email-address')],
                 'links': links,
                 'socialLinks': [{'title': n.get('title'), 'url': urljoin(SOURCE, n['href'])} for n in row.select('.social-media-block a')],
                 'offer': text(bio), 'offerHtml': bio.decode_contents() if bio else None,
                 'galleryUrls': gallery_urls, 'images': [], 'rawEntryHtml': str(row)}
        for img in row.select('img'):
            record = image_record(img, SOURCE, 'listing')
            if record:
                stand['images'].append(record)
        for url in gallery_urls:
            if url not in galleries:
                path = RAW / ('gallery-' + urlsplit(url).path.strip('/').replace('/', '-') + '.html')
                fetch(url, path)
                page = BeautifulSoup(path.read_text(), 'html.parser')
                content = page.select_one('#main-content')
                assert content, f'Missing content on {url}'
                records = [image_record(img, url, 'gallery') for img in content.select('img')]
                galleries[url] = {'url': url, 'archivePath': str(path.relative_to(ROOT)),
                                  'title': text(page, 'title'), 'text': text(content),
                                  'images': [r for r in records if r]}
                assert galleries[url]['images'], f'No gallery images on {url}'
            stand['images'].extend(galleries[url]['images'])
        stands.append(stand)
        print(f"{stand['name']}: {len(stand['images'])} images", flush=True)

    urls = {v['sourceUrl'] for s in stands for i in s['images'] for v in i['variants']}
    def download(url):
        basename = re.sub(r'[^A-Za-z0-9._-]', '-', unquote(Path(urlsplit(url).path).name))
        path = MEDIA / (hashlib.sha256(url.encode()).hexdigest()[:12] + '-' + basename)
        fetch(url, path)
        return url, {'localPath': '/' + str(path.relative_to(ROOT / 'public')),
                     'bytes': path.stat().st_size, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
    with ThreadPoolExecutor(max_workers=4) as pool:
        assets = dict(pool.map(download, sorted(urls)))
    for stand in stands:
        for image in stand['images']:
            image['localPath'] = assets[image['sourceUrl']]['localPath']
            for variant in image['variants']:
                variant.update(assets[variant['sourceUrl']])
    output = {'appName': 'MarketBites', 'sourceUrl': SOURCE,
              'fetchedAt': datetime.now(timezone.utc).isoformat(), 'sourceCategory': 'Ausschank',
              'sourceCategories': categories, 'standCount': len(stands),
              'galleryCount': len(galleries), 'imageCount': sum(len(s['images']) for s in stands),
              'downloadedAssetCount': len(assets), 'stands': stands}
    dump(ROOT / 'data/stands.json', output)
    dump(ROOT / 'data/source/galleries.json', list(galleries.values()))
    dump(ROOT / 'data/source/assets.json', assets)
    print(f"Imported {len(stands)} stands, {len(galleries)} galleries, {output['imageCount']} images, {len(assets)} files.")


if __name__ == '__main__':
    main()
