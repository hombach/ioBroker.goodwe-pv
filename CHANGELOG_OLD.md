![Logo](admin/goodwe-pv.png)

# iobroker.goodwe-pv

## Versions

![Beta](https://img.shields.io/npm/v/iobroker.goodwe-pv.svg?color=red&label=beta)
![Stable](https://iobroker.live/badges/goodwe-pv-stable.svg)
![Installed](https://iobroker.live/badges/goodwe-pv-installed.svg)

[![NPM](https://nodei.co/npm/iobroker.goodwe-pv.png?downloads=true)](https://nodei.co/npm/iobroker.goodwe-pv/)

## Changelog - OLD CHANGES
## 0.2.4 (2026-08-07)

- (hombach) add missing descriptions to DeviceInfo and BMSInfo states
- (hombach) remove placeholder desc "-" from states without a meaningful description
- (hombach) remove unused Rtc field from GoodWeRunningData type
- (hombach) updated dependencies

## 0.2.3 (2026-07-18)

- (hombach) replace deprecated role value.power.consumption with value.energy.consumed
- (hombach) replace value.power.produced with value.energy.produced for accumulated kWh states
- (hombach) replace invalid roles value.power.apparent and value.signal with valid alternatives

## 0.2.2 (2026-07-12)

- (hombach) assign semantic ioBroker roles to many states
- (hombach) fix PowerFactor scaling: signed int / 1000 instead of uint / 100
- (hombach) fix TotalReactivePower sign: use signed int (VAR can be negative)
- (hombach) fix EnergyTotalSell/Buy unit: GM3000 meter float is in Wh, divide by 1000

## 0.2.1 (2026-07-12)

- (hombach) add GoodWe manufacturer link to README
- (hombach) remove debug code (checkPasswordAsync/checkGroupAsync) from onReady
- (hombach) disable unused onStateChange handler (no writable states)
- (hombach) add runtime validation for pollCycle config parameter
- (hombach) expose DerateFlag as ioBroker state in RunningData
- (hombach) fix UTF-8 encoding corruption in all i18n translation files

## 0.2.0 (2026-07-05)

- (hombach) added units
- (hombach) replace chai/sinon-chai test dependencies with node:assert
- (hombach) fix test runner TS5011 rootDir error
- (hombach) remove redundant mocha/@types/mocha devDependencies (already included in @iobroker/testing)

## 0.1.0 (2026-06-19)

- (ioBroker-Bot) Adapter requires admin >= 7.8.23 now.
- (hombach) refactored to TypeScript
- (hombach) upgraded adapter-core
- (hombach) added units
- (hombach) fixed repoChecker warnings

## 0.0.1 (2026-06-14)

- (hombach) initial release based on ioBroker.goodwe by FossyTom
