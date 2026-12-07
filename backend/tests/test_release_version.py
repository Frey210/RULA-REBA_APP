import json
from pathlib import Path
import tomllib

from app.version import APP_VERSION


def test_release_version_matches_desktop_distribution_and_api(client):
    root = Path(__file__).resolve().parents[2]
    desktop = json.loads((root / 'desktop/package.json').read_text())['version']
    backend = tomllib.loads((root / 'backend/pyproject.toml').read_text())['project']['version']
    assert desktop == backend == APP_VERSION
    assert client.get('/api/v1/version').json()['app_version'] == desktop
    assert client.get('/openapi.json').json()['info']['version'] == desktop
