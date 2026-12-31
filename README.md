# Kaspa Mainnet Node v2.3.0 for Windows 11

**Token Depot · Windows 11 x64 · Unsigned pre-release 0.3.0-rc.1**

> **Already running MyKAI? Keep it running.** This installer adds a second node. Your MyKAI dashboard will still say **Kaspad v2.1.0**. Open Token Depot Setup to see **v2.3.0**. If you want to update the version inside MyKAI, stop here.

**[Download the Windows 11 x64 installer ZIP](https://github.com/token-depot/osp-node-windows/releases/download/v0.3.0-rc.1/TokenDepot-Mainnet-0.3.0-rc.1-Windows-11-x64.zip)**

Use the link above. GitHub's green **Code** button downloads source files. The installer ZIP contains the application, an offline copy of this guide and license notices.

## 1. Check your PC

- Windows 11 on an Intel or AMD x64 PC with administrator access, at least **8 GiB of RAM** and **120 GiB free** on the Windows program drive. Leave extra space for MyKAI and Windows.
- Use an unmetered connection if possible. A second node uses additional disk space, memory, CPU and bandwidth. The first sync can take more than a day.
- If you use MyKAI, check that it is healthy on Mainnet. Note its version, status and peer count. Keep your backups. Leave both data folders separate and never replace MyKAI's Kaspad file.

This free pilot runs one Mainnet node as a Windows service. It connects to peers automatically. It includes no wallet, miner, separate Indexer service or testnet. You never need a wallet phrase, key or payment.

## 2. Check the download before opening it

This build is **unsigned**. Start from the [Token Depot repository](https://github.com/token-depot/osp-node-windows). A checksum can detect a changed download. It cannot prove the publisher's identity. If you cannot confirm the source, stop.

Open the folder containing **TokenDepot-Mainnet-0.3.0-rc.1-Windows-11-x64.zip** in File Explorer. Right-click empty space and choose **Open in Terminal**. Select **Windows PowerShell** if needed. Paste this one line and press Enter.

```powershell
(Get-FileHash -LiteralPath '.\TokenDepot-Mainnet-0.3.0-rc.1-Windows-11-x64.zip' -Algorithm SHA256 -ErrorAction Stop).Hash -eq 'dbaae45d22a96782cd9c2a41b4b85536c20512ea6aba4bb5443b68d7dc615d36'
```

**Look for `True`.** If you get `False` or an error, stop. If you get `True`, right-click the ZIP and choose **Extract All** into a new folder. Open **START-HERE.html** there for the illustrated guide. Keep the folder to check status or remove the node later.

Open PowerShell in the extracted folder the same way. Copy the next line to check the installer.

```powershell
(Get-FileHash -LiteralPath '.\TokenDepot-Mainnet-0.3.0-rc.1-win-x64.exe' -Algorithm SHA256 -ErrorAction Stop).Hash -eq 'a569a7dbc90cb4efaaf5f7221bffb6d1986a2fca23a40676c562267a05a0eaf6'
```

**Continue only if the result is `True`.** Stop on `False`, an error, a missing file or a security block. Leave Windows security protections on.

## 3. Install the separate node

Right-click **TokenDepot-Mainnet-0.3.0-rc.1-win-x64.exe** and choose **Run as administrator**. Windows may show **Unknown publisher**. Approve only if you started this action, the checks passed and you trust the source. If Windows blocks the file or reports a threat, stop.

Wait for **Token Depot | Mainnet Node**. Run one copy at a time. These are illustrations. Your numbers may differ.

![The setup panel shows Ready to install. Review setup is at the lower right.](docs/windows-mainnet/start.svg)

Choose **Review setup**. Check that the location ends in `Token Depot Mainnet\state\osp-node-mainnet`. Choose **Yes** to create the separate service and begin a fresh sync. Choose **No** to cancel. Setup can miss MyKAI in another Windows profile or a portable folder. It still uses its own fixed location.

## 4. Check your new node

Close Setup. The new node keeps running. To see updated numbers, reopen the same installer as administrator. Check for **Automatic startup is on**. After a normal restart, the service starts after a short delay without a desktop login and catches up from its own saved data.

![The running node shows peers, a DAA score, startup status and controls for pause and uninstall.](docs/windows-mainnet/manage.svg)

| Status | What to do |
| --- | --- |
| **Finding peers** | Wait for outbound connections. Check your internet connection. Leave router settings alone. |
| **Syncing** | Leave the PC awake. Progress can pause during an import. Check again in about an hour. Some work can repeat after an interruption. |
| **Synced** | Note the peer count and DAA score. Reopen Setup later to confirm that the score has increased. This number measures chain progress. |
| **Paused** | Choose **Resume node** to restart and restore automatic startup. |
| **Stopped** | Check free space and port conflicts. Choose **Resume node**. If it stops again, keep the data and record the error. |
| **Local node identity is unconfirmed** | Wait for startup and reopen Setup. If this persists, pause the new service and ask for help before treating it as synced. |

Check MyKAI again. It should still show its original version and normal status. If it slows down, pause the Token Depot node. If you are helping with the pilot, report only the versions, status, peer count and two DAA readings with their times. Keep IP addresses, credentials, wallet details and full logs private.

## 5. Pause or remove the Token Depot node

To temporarily return to MyKAI alone, choose **Pause node** in Token Depot Setup and confirm. Reopen Setup to check for **Paused**. This turns off automatic startup and keeps the data. Choose **Resume node** to turn it back on.

To remove the new service, open the same installer, choose **Uninstall**, review the confirmation and choose **Yes**. Wait for Windows to finish. This removes the Token Depot service and its program files. **Its chain data, logs and recovery receipt stay on disk and still use space.**

![The Uninstalled message confirms that Token Depot data has been saved.](docs/windows-mainnet/saved.svg)

Reopen Setup and check for **Uninstalled**. Restart Windows and check MyKAI again. To restore this same build, choose **Review setup** and confirm reuse of the saved Token Depot data. Never point v2.1 at that folder.

## Troubleshooting

| Issue | Safe next step |
| --- | --- |
| A port is occupied | Leave the owning process alone. Setup needs local TCP ports 38110 and 38111. Do not forward them on your router. |
| Unexpected files or ownership warning | Stop. Keep both installations intact and record the exact message. |
| Setup is already running | Return to the first window and allow the current action to finish. |
| Service still stopping | Wait, then reopen Setup. Do not force-quit Kaspad. |
| Removal pending | Close the Windows Services window, then reopen Setup and check status before retrying. |
| Setup incomplete | Use **Uninstall** only if offered to remove recognized leftover program files. Reinstall from the same verified package. |

The service is `osp-node-mainnet`. Its default data folder is `C:\Program Files\Token Depot Mainnet\state\osp-node-mainnet`. Its log is `service.log`. A local **Synced** reading alone does not verify agreement with another operator. This node maintains current consensus data and UTXO and covenant indexes. Historical KCC20 coverage requires a separate Indexer.

The installed NOTICE still says “Private test build” because the executable is identical to the one tested in the Windows lab. The [test report](https://github.com/token-depot/osp-node-windows/blob/v0.3.0-rc.1/TESTING.md) explains the pilot limits.

## Release files and source

[Release page](https://github.com/token-depot/osp-node-windows/releases/tag/v0.3.0-rc.1) · [Build from the pinned inputs](BUILD.md) · [Windows test report](TESTING.md)

| File | SHA-256 |
| --- | --- |
| [Windows ZIP](https://github.com/token-depot/osp-node-windows/releases/download/v0.3.0-rc.1/TokenDepot-Mainnet-0.3.0-rc.1-Windows-11-x64.zip.sha256) | `dbaae45d22a96782cd9c2a41b4b85536c20512ea6aba4bb5443b68d7dc615d36` |
| [Setup EXE](https://github.com/token-depot/osp-node-windows/releases/download/v0.3.0-rc.1/TokenDepot-Mainnet-0.3.0-rc.1-win-x64.exe.sha256) | `a569a7dbc90cb4efaaf5f7221bffb6d1986a2fca23a40676c562267a05a0eaf6` |

Microsoft documents the [PowerShell file check](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash?view=powershell-5.1) and [SmartScreen warnings](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation).
