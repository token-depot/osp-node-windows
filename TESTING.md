# What was tested on Windows 11 x64

[Installation and removal guide](README.md) · [Build notes](BUILD.md)

**0.3.0-rc.1 is an unsigned pilot for a separate Mainnet node.** The tests used disposable Windows 11 x64 virtual machines with a new MyKAI 0.5.8 profile running Kaspad 2.1.0. No existing operator's profile or database was used. The installer SHA-256 was `a569a7dbc90cb4efaaf5f7221bffb6d1986a2fca23a40676c562267a05a0eaf6`.

## Results

| Check | Observation |
| --- | --- |
| Existing node | Setup detected MyKAI. After installation, its Kaspad process ID, program digest and four listening ports matched the baseline. Its own dashboard stays on its original version. |
| Conflicting service or port | Busy local ports blocked setup before service creation. Duplicate installation was refused. |
| Installation | The review prompt defaulted to No. Confirming created a separate Windows service with its own data folder, Kaspad 2.3.0, UTXO index and covenant index. The local listeners used loopback only. |
| Pause and resume | Pause stopped the service and disabled automatic startup. Resume restored both. After the test terminated the service's own worker, Windows restarted it and local status returned. |
| Reboot | After a normal restart, MyKAI's 2.1.0 process listened again and the 2.3.0 service started automatically. A second restart after removal left MyKAI operating alone. |
| Removal and recovery | In a disconnected test, uninstall removed the service, worker and program folder while retaining the test data. Reinstall reused that folder. The second removal left MyKAI's process, digest and listeners unchanged. |
| Mainnet sync | A separate connected test reached full synchronization with five outbound peers. After a controlled shutdown and cold boot on the same disk, synchronization and advancing scores returned without interactive login. |
| Block comparison | Two nodes under the same operator agreed in four reads of a confirmed block on its hash, selected parent, timestamp and score. An earlier off-chain candidate was rejected. This exercise did not establish public inbound connectivity or independent operator agreement. |
| Package | The clean source rebuilt to the exact tested executable. The 15 included lifecycle tests and Go log writer test passed. The installer form parsed, both Windows Go entry points passed vet and the package check read back all 13 files including the three illustrations. |

## Limits and observations

- A connection limit in the test network initially left the new node without peers. It recovered when the network had enough capacity for both nodes. A running service alone is insufficient evidence of sync.
- One test VM with added instrumentation stopped unexpectedly after about an hour. The cause is unknown. On the original hardware profile, the same guest disk ran for over three hours, synchronized and passed the cold boot check. Two controlled shutdowns required a second virtual power-button request.
- The tests did not cover a physical power loss, a volunteer's PC, simultaneous full sync of two fresh nodes, removal of a fully populated database or SmartScreen behavior after a browser download. The installer was run from local lab media. Keep Windows protections enabled.
- The second node uses additional resources. Pausing it or uninstalling its service is the way back to MyKAI alone. Its retained data still occupies disk space. There is no migration of MyKAI data, automatic update, or testnet install in this build.
