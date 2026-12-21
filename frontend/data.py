async def run_all_sources_refresh():

    # OSV und EOL für das Frontend sperren
    with SessionLocal() as db:
        try: 
         set_job_pending(db, Job.osv_job)
         set_job_pending(db, Job.eol_job)
         db.commit()
        except Exception:
            db.rollback()
            raise

    # SBOM aktualisieren
    try:
        await run_job(
            Job.sbom_job,
            service_function=run_sbom_refresh
        )
    except Exception:
        logger.exception("SBOM refresh failed")

    # OSV und EOL parallel starten
    await asyncio.gather(
        run_job(Job.osv_job, service_function=run_osv_check),
        run_job(Job.eol_job, service_function=run_eol_check)
    )


def set_job_pending(db: Session, job: Job):
    result = db.execute(
        update(JobStatus)
        .where(
            JobStatus.job_name == job.value,
            JobStatus.execution_state.is_(None)
        )
        .values(execution_state="pending")
    )

    if result.rowcount != 1:
        raise RuntimeError(
            f"Job {job.value} ist bereits aktiv oder nicht vorhanden."
        )