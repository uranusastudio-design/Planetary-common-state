/**
 * PCS-SOURCE-LIFECYCLE — provider lifecycle notices for layer cards.
 *
 * A limited-scope amendment to the frozen "Layers" panel, authorized by the GPT
 * ruling `PCS INTERFACE-02 / MFU ruling` (2026-12-15): a source whose provider
 * has announced its own termination must say so on its card before the date
 * arrives. Nothing else about the panel changes — no status value, no
 * checkbox, no legend, nothing drawn on the globe.
 *
 * Pure: no DOM, no network, no timers, no clock of its own. The caller passes
 * `now`. Every statement below is quoted from, or derived from, a first-hand
 * read recorded in `docs/li-p01/interface-01c/source-registry.draft.json` and
 * `docs/li-p01/PCS-SOURCE-LIFECYCLE-01.md`.
 *
 * THE RULE THIS MODULE EXISTS TO KEEP (GPT, M6 deployment authorization,
 * 2026-12-15): a clock may never promote an announcement into an observation.
 * Three things are kept apart and are never collapsed into one word:
 *
 *   ANNOUNCED_TERMINATION_DATE   what the provider published
 *   ANNOUNCED_DEADLINE_REACHED   that date has arrived, by our clock
 *   SERVICE_TERMINATION_OBSERVED PCS actually saw the service stop
 *
 * The first two can be derived from `now`. The third cannot, and this module
 * will not produce it unless the caller hands it an observation. The provider
 * published a date with no time of day, so the deadline day itself is reported
 * as a day on which the service may or may not already have stopped.
 */
(function exposeSourceLifecycle(global) {
  "use strict";

  const ANNOUNCED_TERMINATIONS = Object.freeze({
    shipping: Object.freeze({
      service: "aisstream.io",
      statement: "aisstream.io will be deprecated and shut down on December 31, 2026 (UTC). The API will be inaccessible.",
      /** The date as published. The provider gave no time of day; none is invented. */
      announced_termination_date: "2026-12-31",
      announced_timezone: "UTC",
      announced_time_of_day: null,
      source_url: "https://aisstream.io/documentation",
      read_on: "2026-12-04",
      read_method: "first-hand browser read, verbatim",
      notice_placement: "Documentation page only. The home page carries no shutdown notice.",
      already_in_effect: "New account sign-ups and API key creation are already disabled, so a lost key cannot be reissued before the shutdown date.",
      named_successor: null,
      consequence: "Live vessel positions stop. operationalOverride needs a non-zero live count, so the row falls back to the static Marine Cadastre record, whose parser never fetches: status PARTIAL, and no vessels. Read from the backend code, not observed.",
      archive_is_not_a_fallback: "Marine Cadastre states in its own words that it does not have access to live AIS data feeds. It is an archive, not a replacement live source.",
      observation_continues: "AIS transponders keep transmitting. The service stops, not the observation.",
      history_retained: false,
    }),
  });

  const MS_PER_DAY = 86400000;
  const dayStartUtc = (isoDate) => Date.parse(`${isoDate}T00:00:00Z`);

  /**
   * Lifecycle verdict for one layer at one instant.
   *
   * `observation` is optional and is the ONLY way to reach
   * SERVICE_TERMINATION_OBSERVED. Pass `{ terminated: true, observed_at,
   * evidence }` when PCS has actually seen the service stop. Nothing in this
   * module infers it, and nothing in app.js supplies it today: no such
   * observation has been made.
   */
  function serviceLifecycle(layerId, now, observation) {
    const event = ANNOUNCED_TERMINATIONS[layerId];
    if (!event) return null;

    const dayStart = dayStartUtc(event.announced_termination_date);
    const dayEnd = dayStart + MS_PER_DAY;
    const t = now instanceof Date ? now.getTime() : Date.parse(now);

    if (observation && observation.terminated === true) {
      return {
        ...event,
        state: "SERVICE_TERMINATION_OBSERVED",
        deadline_reached: Number.isFinite(t) ? t >= dayStart : null,
        observed_at: observation.observed_at || null,
        observation_evidence: observation.evidence || "no evidence string supplied",
        days_remaining: null,
      };
    }

    if (!Number.isFinite(t)) {
      return {
        ...event,
        state: "CLOCK_UNREADABLE",
        deadline_reached: null,
        days_remaining: null,
        reason: "A termination is on record but the clock could not be read. The published date is unchanged.",
      };
    }

    if (t < dayStart) {
      return {
        ...event,
        state: "TERMINATION_ANNOUNCED",
        deadline_reached: false,
        days_remaining: Math.ceil((dayStart - t) / MS_PER_DAY),
        days_since_deadline: 0,
      };
    }
    if (t < dayEnd) {
      return {
        ...event,
        state: "ANNOUNCED_DEADLINE_DAY",
        deadline_reached: true,
        days_remaining: 0,
        days_since_deadline: 0,
        reason: "The announced date is today (UTC). The provider published no time of day, so the service may or may not have stopped yet. PCS has not observed it.",
      };
    }
    return {
      ...event,
      state: "ANNOUNCED_DEADLINE_PASSED",
      deadline_reached: true,
      days_remaining: 0,
      days_since_deadline: Math.floor((t - dayEnd) / MS_PER_DAY) + 1,
      reason: "The announced date has passed. Whether the service actually stopped has not been observed by PCS.",
    };
  }

  /** Human headline for each state. No state borrows another's words. */
  function headlineFor(life) {
    const d = `${life.announced_termination_date} ${life.announced_timezone}`;
    switch (life.state) {
      case "TERMINATION_ANNOUNCED":
        return `${life.service} — TERMINATION ANNOUNCED for ${d} (${life.days_remaining} d remaining)`;
      case "ANNOUNCED_DEADLINE_DAY":
        return `${life.service} — ANNOUNCED DEADLINE IS TODAY (${d}); no time of day was published and PCS has not observed the service stop`;
      case "ANNOUNCED_DEADLINE_PASSED":
        return `${life.service} — ANNOUNCED DEADLINE PASSED (${d}, ${life.days_since_deadline} d ago); PCS has not observed the service stop`;
      case "SERVICE_TERMINATION_OBSERVED":
        return `${life.service} — SERVICE TERMINATION OBSERVED${life.observed_at ? ` ${life.observed_at}` : ""}; announced for ${d}`;
      default:
        return `${life.service} — termination announced for ${d}; this machine's clock could not be read`;
    }
  }

  /**
   * Explanation rows to append to a layer card, in the panel's existing
   * `[label, value]` shape. Empty array when there is nothing to announce.
   */
  function lifecycleExplanationRows(layerId, now, observation) {
    const life = serviceLifecycle(layerId, now, observation);
    if (!life) return [];
    if (life.state === "CLOCK_UNREADABLE") {
      return [["Service termination", headlineFor(life)],
              ["Provider's words", life.statement]];
    }
    const past = life.state !== "TERMINATION_ANNOUNCED";
    const rows = [
      ["Service termination", headlineFor(life)],
      ["Provider's words", life.statement],
      ["Notice read", `${life.read_on}, ${life.read_method}. ${life.notice_placement}`],
      ["Named successor", life.named_successor || "NONE. Neither the home page nor the documentation names a successor or alternative service."],
      [past ? "What this changes" : "What will change", life.consequence],
      ["Archive is not a fallback", life.archive_is_not_a_fallback],
      ["Observation vs service", life.observation_continues],
    ];
    if (!past) rows.splice(3, 0, ["Already in effect", life.already_in_effect]);
    if (life.reason) rows.splice(2, 0, ["Announcement vs observation", life.reason]);
    if (life.state === "SERVICE_TERMINATION_OBSERVED") {
      rows.splice(2, 0, ["Observed by", life.observation_evidence]);
    }
    return rows;
  }

  global.PCSSourceLifecycle = Object.freeze({
    ANNOUNCED_TERMINATIONS, serviceLifecycle, lifecycleExplanationRows, headlineFor,
  });
}(typeof globalThis !== "undefined" ? globalThis : window));
