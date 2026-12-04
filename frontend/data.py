from xmlrpc.client import DateTime


APScheduler>=3.11,<4
tzdata

#app/models.py
class JobStatus(Base):
    __tablename__ = "job_status"

    id: Mapped[int] = mapped_column(primary_key=True)

    job_name: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False
    )

    last_failed_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )

    last_successful_at: Mapped[datetime | None] = mapped_column(
        DateTime, nullable=True
    )

    is_running: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )

#app/core/jobs.py
import asyncio
import logging
from datetime import datetime, timezone
from collections.abc import Callable, Awaitable

from sqlalchemy import select, update
from sqlalchemy.orm import Session

# Platzhalter-Import: an dein Datenbankmodul anpassen
from app.core.database import SessionLocal
from app.models import JobStatus


logger = logging.getLogger(__name__)

# Typ einer asynchronen Servicefunktion
JobService = Callable[[Session], Awaitable[None]]


def _utc_now() -> datetime:
    # UTC als naive datetime für MariaDB DATETIME
    return datetime.now(timezone.utc).replace(tzinfo=None)


async def execute_job(
    db: Session,
    job_name: str,
    service_function: JobService,
) -> bool:

    # Prüfen, ob ein entsprechender Job-Eintrag existiert
    job_id = db.scalar(
        select(JobStatus.id).where(
            JobStatus.job_name == job_name
        )
    )

    if job_id is None:
        raise RuntimeError(
            f"Job '{job_name}' wurde nicht gefunden."
        )

    # Job atomar beanspruchen
    result = db.execute(
        update(JobStatus)
        .where(
            JobStatus.job_name == job_name,
            JobStatus.is_running.is_(False),
        )
        .values(is_running=True)
    )

    # Bereits eine andere Ausführung aktiv?
    if result.rowcount != 1:
        db.rollback()

        logger.info(
            "Job '%s' läuft bereits. Keine neue Ausführung.",
            job_name,
        )
        return False

    # RUNNING dauerhaft speichern
    db.commit()

    try:
        # Eigentliche Fachlogik ausführen
        await service_function(db)

        # Erfolgreich abgeschlossen:
        # Fachliche Änderungen und Jobstatus gemeinsam speichern
        db.execute(
            update(JobStatus)
            .where(JobStatus.job_name == job_name)
            .values(
                is_running=False,
                last_successful_at=_utc_now(),
            )
        )
        db.commit()

        logger.info(
            "Job '%s' erfolgreich abgeschlossen.",
            job_name,
        )

        return True

    except (Exception, asyncio.CancelledError):
        # Nicht gespeicherte fachliche Änderungen zurücknehmen
        db.rollback()

        # Fehlerstatus speichern und Job freigeben
        db.execute(
            update(JobStatus)
            .where(JobStatus.job_name == job_name)
            .values(
                is_running=False,
                last_failed_at=_utc_now(),
            )
        )
        db.commit()

        logger.exception(
            "Job '%s' ist fehlgeschlagen oder wurde abgebrochen.",
            job_name,
        )

        raise


async def run_job(
    job_name: str,
    service_function: JobService,
) -> bool:

    # Eigene Session für jeden Job-Aufruf
    with SessionLocal() as db:
        return await execute_job(
            db,
            job_name,
            service_function,
        )
#app/core/scheduler.py

from zoneinfo import ZoneInfo

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.core.jobs import run_job

# Platzhalter-Imports: an deine tatsächlichen Servicepfade anpassen
from app.services.sbom import run_check_sbom
from app.services.osv import run_check_osv
from app.services.eol import run_check_eol


def create_scheduler() -> AsyncIOScheduler:

    scheduler = AsyncIOScheduler(
        timezone=ZoneInfo("Europe/Berlin"),
        job_defaults={
            "max_instances": 1,
            "coalesce": True,
        },
    )

    # SBOM: täglich um 01:00 Uhr
    scheduler.add_job(
        run_job,
        trigger="cron",
        hour=1,
        minute=0,
        id="sbom_job",
        args=("sbom_job", run_check_sbom),
    )

    # OSV: alle 10 Stunden
    scheduler.add_job(
        run_job,
        trigger="interval",
        hours=10,
        id="osv_job",
        args=("osv_job", run_check_osv),
    )

    # EOL: täglich um 04:00 Uhr
    scheduler.add_job(
        run_job,
        trigger="cron",
        hour=4,
        minute=0,
        id="eol_job",
        args=("eol_job", run_check_eol),
    )

    return scheduler


## scheduler_main.py


import asyncio
import signal

from app.core.scheduler import create_scheduler


async def main():

    scheduler = create_scheduler()
    scheduler.start()

    print("Scheduler wurde gestartet.")

    stop_event = asyncio.Event()
    loop = asyncio.get_running_loop()

    # Auf reguläres Beenden reagieren
    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, stop_event.set)
        except NotImplementedError:
            signal.signal(
                sig,
                lambda *_: loop.call_soon_threadsafe(
                    stop_event.set
                ),
            )

    try:
        await stop_event.wait()

    finally:
        scheduler.shutdown(wait=False)
        print("Scheduler wurde beendet.")


if __name__ == "__main__":
    asyncio.run(main())
def verify_existing_job(db: Session, job_name: Job) -> None:
    """
    Überprüft, ob ein Job-Eintrag existiert.
    Falls nicht, wird ein Eintrag erstellt.
    """
    job_id = db.scalar(
        select(JobStatus.id).where(
            JobStatus.job_name == job_name.value
        )
    )

    if job_id is None:
        db.add(JobStatus(job_name=job_name.value))
        db.commit()
    class Job(str, Enum):
    sbom_job = "sbom_job"
    osv_job = "osv_job"
    eol_job = "eol_job"