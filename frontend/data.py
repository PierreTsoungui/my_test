import re
import gitlab
import os
#python-gitlab==9.0.1
GITLAB_URL = "https://gitlab.com"
GITLAB_TOKEN = os.getenv("GITLAB_TOKEN")

gl = gitlab.Gitlab(
    url=GITLAB_URL,
    private_token=GITLAB_TOKEN
)

project = gl.projects.get(123)


def get_tags_with_commit_sha() -> dict[str, list[dict[str, str]]]:

    tags = project.tags.list(
        get_all=True,
        order_by="version",
        sort="desc"
    )

    grouped_tags: dict[
        str,
        list[tuple[tuple[int, int, int], dict[str, str]]]
    ] = {}

    for tag in tags:

        # Erwartetes Format: 10.1.2 oder v10.1.2
        match = re.fullmatch(r"v?(\d+)\.(\d+)\.(\d+)", tag.name)

        if not match:
            continue

        major, minor, patch = map(int, match.groups())

        # Erst Versionen ab 10.0.0 berücksichtigen
        if (major, minor, patch) < (10, 0, 0):
            continue

        minor_version = f"{major}.{minor}"

        grouped_tags.setdefault(minor_version, []).append(
            (
                (major, minor, patch),
                {
                    "tag": tag.name,
                    "version": f"{major}.{minor}.{patch}",
                    "commit_sha": tag.commit["id"]
                }
            )
        )

    result = {}

    for minor_version, releases in grouped_tags.items():

        # Nach vollständiger Versionsnummer absteigend sortieren
        releases.sort(key=lambda item: item[0], reverse=True)

        # Die beiden neuesten Releases behalten
        result[minor_version] = [
            release_data
            for _, release_data in releases[:2]
        ]

    return result
 #id  brauchen wir  dann  um die  Sbom zu  download, oder  selber die  Erzeugen  per  api anzufördern
def get_iden_per_product_version(pv_with_ssha_list: dict[list[str, str]] |None=None):

    new_pv_with_ssha=get_tags_with_commit_sha()

    if new_pv_with_ssha in None:
        return
    #new_pv_with_ssha  durchgehen , gibt es für  die  Im db  gespeicherte version  eine  neue ssha ,also path
    # muss notiert ,aber  später  aktaulisieren  , wenn  die  Sbom ok  war 
