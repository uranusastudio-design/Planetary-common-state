# Normaliser used to compare historical control outputs across runs.
# Timing fields differ between runs by construction: the same code on a quieter
# machine finishes faster. Everything else must match exactly.
#
# The earlier normaliser missed `"wallClockMs": 700` — an integer with a space
# after the colon — and so reported 18 and 12 "differing lines" in c01-c09 and
# f01-f06 that were entirely wall-clock numbers, all of them SMALLER on the
# quiet machine. Recorded here because a normaliser that under-matches makes a
# clean result look dirty, and one that over-matches hides a real change; this
# one names the fields it erases.
s/[0-9]+\.[0-9]+(e[-+]?[0-9]+)?//g
s/"[a-zA-Z]*([Mm]s|MS)":[[:space:]]*[0-9]+/"TIMING":T/g
s/[0-9]{4}-[0-9]{2}-[0-9]{2}T[^"]*//g
s/[0-9]+ms//g
s/"(peakRssBytes|elapsed|duration|startedAt|finishedAt)":[[:space:]]*[0-9]+/"\1":T/g
