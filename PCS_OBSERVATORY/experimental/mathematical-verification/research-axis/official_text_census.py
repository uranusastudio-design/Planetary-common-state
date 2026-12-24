"""Which words are in Clay's own seven problem descriptions?

usage: python3 -I official_text_census.py FOLDER-WITH-THE-SEVEN-PDFS > official-text-census.mjs

Reads the official PDFs with pdftotext and writes counts, hashes and page counts.
It never writes the text itself: the documents are Clay's, and this repository is
public. A count says a word is or is not there. It says nothing about meaning.
"""
import hashlib, json, pathlib, re, subprocess, sys

BASE = 'https://www.claymath.org/wp-content/uploads/2022/'
DOCUMENTS = {
    'POINCARE': ('06/poincare.pdf', 'J. Milnor', 'THE POINCAR'),
    'HODGE': ('06/hodge.pdf', 'P. Deligne', 'THE HODGE CONJECTURE'),
    'RIEMANN': ('05/riemann.pdf', 'E. Bombieri', 'the Riemann Hypothesis'),
    'BSD': ('05/birchswin.pdf', 'A. Wiles', 'BIRCH AND SWINNERTON-DYER'),
    'YANG_MILLS': ('06/yangmills.pdf', 'A. Jaffe, E. Witten', 'QUANTUM YANG'),
    'NAVIER_STOKES': ('06/navierstokes.pdf', 'C. L. Fefferman', 'EXISTENCE AND SMOOTHNESS'),
    'P_VS_NP': ('06/pvsnp.pdf', 'S. Cook', 'P VERSUS NP'),
}
WORDS = {
    'temperature': r'\btemperatures?\b', 'heat': r'\bheat(ed|ing|s)?\b', 'time': r'\btimes?\b',
    'geometry': r'\bgeometr\w*', 'manifold_variety_curve': r'\b(manifolds?|variet(y|ies)|curves?)\b',
}


def split_references(text):
    """Main text and bibliography, split at the last line that is only that heading."""
    heads = [m.start() for m in re.finditer(r'(?mi)^\s*(references|bibliography)\s*$', text)]
    return (text[:heads[-1]], text[heads[-1]:]) if heads else (text, '')


def main():
    folder = pathlib.Path(sys.argv[1])
    out = {}
    for key, (path, author, title) in DOCUMENTS.items():
        pdf = folder / pathlib.Path(path).name
        text = subprocess.run(['pdftotext', '-layout', str(pdf), '-'], capture_output=True, check=True).stdout.decode()
        assert title in text, f'{pdf.name} is not the document it should be'
        body, references = split_references(text)
        count = lambda part: {w: len(re.findall(p, part, re.I)) for w, p in WORDS.items()}
        out[key] = {'url': BASE + path, 'author': author, 'sha256': hashlib.sha256(pdf.read_bytes()).hexdigest(),
                    'characters': len(text), 'referencesFound': bool(references), 'body': count(body), 'references': count(references)}
    print('/* Written by official_text_census.py. Counts and hashes only; do not edit. */\nexport const CENSUS = ', end='')
    json.dump({'schema': 'pcs-mvl-official-text-census-1', 'readOn': '2026-12-24', 'documents': out}, sys.stdout, indent=1, ensure_ascii=False)
    print(';')


main()
