async def run_all_sources_refresh():

    # 1. SBOM vollständig aktualisieren
    try:
        await run_job(
            Job.sbom_job,
            service_function=run_sbom_refresh
        )
    except Exception:
        logger.exception("SBOM refresh failed")

    # 2. OSV und EOL parallel starten
    await asyncio.gather(
        run_job(
            Job.osv_job,
            service_function=run_osv_check
        ),
        run_job(
            Job.eol_job,
            service_function=run_eol_check
        )
    )