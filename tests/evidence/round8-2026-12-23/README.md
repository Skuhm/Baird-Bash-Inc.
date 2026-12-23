# Round 8 raw evidence

- **runs.tsv:** every run with batch, start and end (UTC, 23 December 2026), exit code, seconds, machine load, environment and command. Exit 137 marks a run whose time limit I removed while it played.
- **logs/:** one folder per batch. p1 to p6x follow the priorities. A, B, C, E and G are the repeats and regressions. F holds browser runs repeated alone. L is the check on the newer game (dc3f9c5). bite holds the mimic traces.
- **records/:** the JSON records, gzipped when large. The name starts with the batch.
- **screens/:** a few pictures: gates, dials, walks, a menu control and one refused series with its mask.
- **repro/:** the batch runner, the run lists and the probes for the mimic bite.

Paths in the logs are those of the test machine. Failed runs keep their own names and were never overwritten.
