"""Gera o ZIP de entrega com uma lista explícita de arquivos do projeto."""

import hashlib
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
DIRECTORIES = [
    "src",
    "web",
    "data",
    "tests",
    "docs",
    "outputs",
    "scripts",
    ".github",
    "evidencias",
]
FILES = [
    "README.md",
    ".gitignore",
    "requirements.txt",
    "requirements-lock.txt",
    "package.json",
    "package-lock.json",
    "VALIDACAO_FINAL.md",
    "DEMONSTRACAO_PITCH.md",
]


def package():
    destination = ROOT / "dist"
    destination.mkdir(exist_ok=True)
    archive = destination / "PROJETO_ROTA_INTELIGENTE_FINAL.zip"
    entries = [ROOT / file for file in FILES]
    for directory in DIRECTORIES:
        entries.extend(
            path
            for path in (ROOT / directory).rglob("*")
            if path.is_file()
            and "__pycache__" not in path.parts
            and path.suffix not in {".pyc", ".log"}
        )
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED) as output:
        for path in sorted(entries):
            output.write(path, "rota-inteligente/" + path.relative_to(ROOT).as_posix())
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    archive.with_suffix(".sha256").write_text(
        digest + "  " + archive.name + "\n", encoding="ascii"
    )
    print(f"{archive.name}: {len(entries)} arquivos, {archive.stat().st_size} bytes")
    print(f"SHA-256: {digest}")


if __name__ == "__main__":
    package()
