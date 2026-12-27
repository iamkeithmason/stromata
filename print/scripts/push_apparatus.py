"""Copy a title's apparatus files into Supabase (`print_edition_apparatus`, migration 051).

Usage: python3 print/scripts/push_apparatus.py <slug> [--kinds=corrections,map] [--write]
Dry run by default: says, per kind, whether the database lacks it, matches it, or holds something different.
--write adds the missing kinds. A kind the database already holds in a different form is left alone unless
--overwrite is given too, because once a kind has moved the database is its source and the file is the older copy.
Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. No public page reads the table, so nothing to refresh.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from edition import FILES, ApparatusError, Edition, fetch_rows, request  # noqa: E402


def plan(files, stored, overwrite=False):
    """kind -> what to do with it: 'no file', 'same', 'add', 'replace' or 'differs' (left alone)."""
    out = {}
    for kind, content in files.items():
        if content is None:
            out[kind] = "no file"
        elif kind not in stored:
            out[kind] = "add"
        elif stored[kind] == content:
            out[kind] = "same"
        else:
            out[kind] = "replace" if overwrite else "differs"
    return out


def main(argv):
    slugs = [a for a in argv if not a.startswith("--")]
    if len(slugs) != 1:
        sys.exit("usage: python3 print/scripts/push_apparatus.py <slug> [--kinds=a,b] [--write] [--overwrite]")
    kinds = next((a.split("=", 1)[1].split(",") for a in argv if a.startswith("--kinds=")), list(FILES))
    if unknown := set(kinds) - set(FILES):
        sys.exit(f"unknown kinds: {', '.join(sorted(unknown))}")
    ed = Edition(slugs[0], source="files")
    slug = ed.settings["edition_slug"]
    try:
        files = {k: ed.file(k) for k in kinds}
        todo = plan(files, fetch_rows(slug), "--overwrite" in argv)
        for kind, action in todo.items():
            print(f"  {kind:<13} {action}")
        rows = [k for k, a in todo.items() if a in ("add", "replace")]
        if "--write" not in argv:
            print(f"dry run: {len(rows)} to write")
            return 0
        if rows:
            found = request(f"print_editions?select=id&slug=eq.{slug}")
            if not found:
                sys.exit(f"no print_editions row with slug {slug}: create it in /admin/print-editions first")
            request("print_edition_apparatus?on_conflict=edition_id,kind", "POST",
                    [{"edition_id": found[0]["id"], "kind": k, "content": files[k]} for k in rows],
                    prefer="resolution=merge-duplicates,return=minimal")
        after = fetch_rows(slug)
    except ApparatusError as e:
        sys.exit(f"database: {e}")
    wrong = [k for k in rows if after.get(k) != files[k]]
    if wrong:
        sys.exit(f"written but not read back the same: {', '.join(wrong)}")
    print(f"wrote {len(rows)}, read back and identical")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
