from .indeed import IndeedCrawler
from .kleinanzeigen import KleinanzeigenCrawler
from .linkedin import LinkedInCrawler
from .stepstone import StepStoneCrawler

CRAWLERS = {c.platform: c for c in (StepStoneCrawler, LinkedInCrawler, IndeedCrawler, KleinanzeigenCrawler)}
