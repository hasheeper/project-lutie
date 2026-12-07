// Paths use the 1653 × 753 coordinate system of the original transparent artwork.
// Each English letter pairs its glass body with its crystal facet highlights so every
// glyph can animate in lockstep while preserving 0px static drift against the master art.
const letters = [
  {
    key: 'L',
    cx: 576, cy: 308,
    body: 'M479 202H544V203C523 203 520 214 520 237V388C520 405 520 411 533 411H593C632 411 657 396 672 364L673 364 656.5 415H479V414C498 413 504 406 504 385V235C504 214 501 203 479 203Z',
    facets: [
      'M481 203C501 204 504.5 219 504.5 239V381C512 343 509 282 513 241C514 217 517 207 537 203C522 204 515 213 512 224C509 214 499 204 481 203Z',
      'M480 414C506 409 506 396 507 374C509 394 511 399 517 404C528 413 536 412 564 414ZM587 412C638 411 654 394 671 369C659 391 653 407 656 414C636 410 617 414 587 414Z',
    ],
  },
  {
    key: 'u',
    cx: 833, cy: 340,
    body: 'M748 262.5H784V359C784 389 795 408.5 825 408.5C851 408.5 877 386 881.5 363V294C881.5 275 879 265 861 264V262.5H897V386C897 405 900 413 919 414V415H882V374C868 401 844 417.5 816 417.5C784 417.5 769 394 769 364V293C769 274 766 265 748 264Z',
    facets: [
      'M749 263C771 265 770 288 770 303V364C774 344 773 301 780 280L783.5 265C780 267 777 272 776 277C770 268 761 264 749 263ZM862 263C880 265 882 279 882 297V364C888 337 884 304 891 286L896.5 266C892 269 890 273 889 278C885 268 876 263 862 263Z',
      'M770 371C774 392 786 408 805 414C820 419 842 412 853 402C829 417 815 408 804 403C786 397 781 384 779 369Z',
      'M882.5 380C887 399 883 407 883 414C890 405 897 411 912 414C895 411 890 397 890 389Z',
    ],
  },
  {
    key: 't',
    cx: 1056, cy: 310,
    body: 'M1051.3 204H1052V262.5H1098V267H1052V377C1052 399 1060 407 1076 407C1089 407 1097 399 1103 390L1104 390.5C1093 409 1082 416.5 1066 416.5C1045 416.5 1036.7 403 1036.7 383V267H1008V266C1034 260 1047 236 1051.3 204Z',
    facets: [
      'M1010 266C1035 260 1047 240 1051 207C1050 235 1053 247 1046 256C1040 263 1036 264 1031 266Z',
      'M1037 267C1046 274 1049 282 1051.5 296C1046 299 1042 310 1038 339Z',
      'M1038 374C1041 399 1055 414 1075 413C1066 417 1053 415 1048 408C1043 397 1042 386 1038 374Z',
    ],
  },
  {
    key: 'i',
    cx: 1216, cy: 337,
    body: 'M1187 275C1202 271 1214 265 1223.7 260V386C1223.7 406 1227 413 1245 414V415H1188V414C1204 413 1208 406 1208 386V300C1208 277 1205 271.5 1187 276Z',
    facets: [
      'M1188 275C1204 272 1208 278 1208 301V352C1213 332 1211 300 1222.5 265C1217 269 1214 275 1213 279C1208 273 1203 273 1188 275Z',
      'M1190 414C1207 409 1209 396 1210 379C1213 396 1213 403 1218 406C1225 412 1231 413 1244 414C1223 412 1213 407 1207 412Z',
    ],
  },
  {
    key: 'e',
    cx: 1410, cy: 339,
    // Upper counter is cut through the glass via evenodd fill-rule.
    body: 'M1481.5 317H1355C1351 339 1355 366 1368 385C1382 404 1399 410 1422 410C1449 410 1467 395 1480 379L1481 379.7C1466 405 1442 417 1414 417C1367 417 1337.8 382 1337.8 341C1337.8 297 1373 261.6 1413 261.6C1448 261.6 1474 283 1481.5 317ZM1356 313H1454C1461 313 1464 311 1462 302C1458 278 1437 264 1414 264C1386 264 1365 284 1356 313Z',
    facets: [
      'M1408 263C1376 268 1352 293 1344 320C1339 340 1343 365 1351 379C1341 345 1353 330 1355 312C1363 282 1384 268 1408 263Z',
      'M1426 264C1451 269 1470 288 1479 313C1471 308 1467 307 1464 309C1465 289 1446 269 1426 264Z',
    ],
  },
];

// The six subtitle glyphs are traced from the original, each in its own local coordinates.
// Ring order marks center-outward stagger distance (水/的 = 0, 与/孩 = 1, 光/子 = 2).
const caption = [
  // 光
  [501, 526, 2, `M14 77.8C25.1 70.2 29.4 62.5 30.7 47.8L31.3 41 20.2 41C13.9 41 8.9 40.6 8.5 40C8.1 39.3 13.5 39 24 39L40.1 39 39.8 23C39.6 14.2 39.7 7 40 7C40.3 7 42.2 7.5 44.3 8.1C47.9 9.1 48.1 9.3 46.6 10.9C45.2 12.4 45 14.9 45.2 25.6L45.5 38.5 56.8 38.8L68.2 39.1 70.2 36.5L72.2 34 75.5 36.7C80.4 40.8 80.2 40.9 66.2 41.2L53.5 41.5 53.2 56.9C52.9 75.4 52.7 75 63 75C72.1 75 73.9 73.7 74.8 66.5C75.5 59.9 77 59.9 77 66.5C77 69.5 77.6 72.9 78.2 74C80.8 78.1 77.3 79.5 64 79.8C47.4 80.3 48 81.2 48 58.5L48 41 42.7 41C39.1 41 37.3 41.4 37.2 42.2C35.7 61.1 29.3 72.4 16.5 78.8C8.7 82.6 7.6 82.2 14 77.8Z
    M54 31.2C55.6 28.6 58.3 23.4 60 19.7C63.6 12.1 63.2 12.3 67.1 15.1C70.2 17.2 70.9 19 68.7 19C68 19 64.1 22.8 60 27.5C51.6 37.1 49.6 38.3 54 31.2Z
    M27.3 33.2C26.7 32.8 25.8 31.1 25.4 29.5C24.5 25.7 20.4 17.4 19 16.5C18.5 16.2 18 15.4 18 14.9C18 13.2 27.2 20.3 29.1 23.5C32.2 28.4 30.8 35.4 27.3 33.2Z`],
  // 与
  [652, 526, 1, `M51.8 79.9C51.6 78.4 50.1 76.8 47.6 75.4L43.7 73.2 50.1 73.7C59.6 74.5 61.1 71.6 62.6 50.6L63.3 41 45.8 41C28.9 41 28.2 41.1 27.7 43.1C27.3 44.8 26.8 45 25.3 44.1C20.9 41.6 20.9 41.5 22.4 38.4C24 35.2 27.4 9.5 26.5 8C25.7 6.7 27.3 6.8 30.7 8.2C34.5 9.8 34.6 10 33.2 10.9C32.5 11.3 31.7 14 31.3 16.8L30.7 22 46.6 22L62.4 22 65 19.5L67.6 17 70.5 20L73.4 23 52.3 23C35.7 23 31.1 23.3 30.7 24.3C30.4 25.1 29.9 28.7 29.5 32.3L28.8 39 45.1 39C59.9 39 61.6 38.8 63.5 37L65.6 35.1 68.5 37.4C71.4 39.7 71.4 39.9 69.7 41.7C68.6 43 68 45.3 68 48.6C68 56.1 65.5 71.2 63.6 74.8C60.6 80.5 52.4 84.1 51.8 79.9Z
    M7.5 57C7.1 56.3 13.3 56 26.6 56C45.4 56 46.5 55.9 48.6 53.9L50.9 51.7 53.9 54.3C55.5 55.6 56.6 57 56.3 57.3C55.3 58.4 8.2 58.1 7.5 57Z`],
  // 水
  [801, 526, 0, `M36.8 79.8C36.6 78.4 35.1 76.8 33 75.7L29.5 73.8 33.7 74.4C41.3 75.5 41.1 76.3 40.8 39.4C40.6 21.6 40.8 7 41.1 7C45 7 49.1 10.2 47 11.5C44.6 13 47.1 25.3 52 36.3L53.7 40.1 58 35.3C60.3 32.7 63.3 28.6 64.7 26.2C67.6 21.2 67.6 21.2 71.2 24.7C74.4 27.7 74.7 29 72.4 29C70.5 29 56 39.8 55.3 41.7C53.8 45.5 66.4 60 75.8 65.3L81.5 68.5 77.8 69.1C75.8 69.4 73.3 70.3 72.4 71.1C68.1 74.6 53.3 51.5 48.4 33.8L46.1 25.5 46.1 50.3C46 67.1 45.6 75.8 44.8 77.3C42.3 82.1 37.4 83.6 36.8 79.8Z
    M11.3 69.6C19.8 61.3 28 46.3 29.6 35.9L30.3 31.8 20.2 32.1C14.7 32.3 9.8 32.2 9.4 31.7C9 31.3 13.4 31 19.2 31C28.5 31 29.9 30.8 31.5 29L33.3 27 36.1 29.6L38.8 32.2 36.9 34.1C35.9 35.1 35 36.6 35 37.4C35 38.2 32.7 43.4 29.9 49C24.6 59.6 17.1 68.3 9.9 72.4C6.8 74.1 6.9 73.9 11.3 69.6Z`],
  // 的
  [957, 526, 0, `M57.6 79.6C57.3 78.2 55.6 76.6 53.5 75.6C49 73.4 49 73.4 55.9 73.8C61 74.1 62 73.9 62.9 72.2C64.3 69.6 66 50.3 66 36.8L66 26 56.8 26L47.5 26 44.3 31.9C42.5 35.2 39.4 39.5 37.5 41.5L34.1 45.2 33.8 60.4L33.5 75.5 31.2 75.8C29.3 76.1 29 75.7 29 73.1C29 70.4 28.7 70.2 26.2 70.4C24.7 70.6 21.4 70.8 18.8 70.9C14.2 71 14 71.1 14 73.8C14 76.9 12.4 79 10.1 79C8.7 79 8.5 75.7 8.8 50.5C8.9 34.8 9.3 22 9.6 21.9C9.8 21.8 11.4 22.4 13.1 23C14.7 23.7 16.3 24 16.6 23.7C17.4 22.9 20 12.8 20 10.2C20 7.7 20.8 7.5 24.5 9.2C26.9 10.3 27.9 12 26.2 12C25.5 12 20.8 19.6 19.2 23.2C19 23.7 21.1 24 23.9 24C26.7 24 29 23.6 29 23C29 22.4 29.8 22 30.8 22C33.2 22 36.6 25.5 35.1 26.5C33.7 27.3 33.6 43 35 43C37.5 43 47 17.7 47 10.8C47 7.3 47.8 6.9 51.6 8.5L54.7 9.8 51.5 16.6L48.2 23.5 56.2 23.8C62.5 24 64.6 23.7 66.1 22.4C67.7 20.9 68.1 20.9 70.4 22.7C73.1 24.6 73.7 26.5 72 27.5C71.4 27.8 71 32.5 71 37.8C70.9 52.4 69.2 71.5 67.6 75.4C66.3 78.5 61.8 82 59.2 82C58.6 82 57.9 80.9 57.6 79.6Z
    M29 58L29 47 21.5 47L14 47 14 58L14 69 21.5 69L29 69 29 58Z
    M51.7 57.2C51.4 56.8 50.7 54.5 50 52.1C49.4 49.7 47.8 46 46.4 43.9C43.2 38.7 44.7 39 50.9 44.6C55 48.3 56 49.8 56 52.4C56 56.4 53.1 59.6 51.7 57.2Z
    M28.8 35.8L29.1 26 21.6 26L14.2 26 13.9 29.2C13.7 31 13.7 35.6 13.8 39.3L14.2 46.1 21.3 45.8L28.5 45.5 28.8 35.8Z`],
  // 孩
  [1101, 526, 1, `M16.6 79.5C16.2 78 14.7 76.4 12.7 75.5L9.5 74 13.3 74.6C19.5 75.5 20 74.4 20 60.9C20 54.3 19.7 49 19.4 49C18.3 49 12.5 53.4 11.6 54.8C11 55.9 10.4 55.6 8.9 53.4C6.1 49.1 6.4 48.7 13.5 46L20 43.6 20 35.3C20 28.6 20.3 27.2 21.4 27.6C22.9 28.2 24.3 26.1 27.4 18.7L28.9 14.9 19.9 15.1C14.2 15.2 10.5 14.9 9.7 14.1C8.9 13.3 11.1 13 18.5 13C26.3 13 28.7 12.7 30.2 11.3C32 9.7 32.2 9.8 34.8 12.4L37.5 15.1 34.9 17C30.3 20.4 24.5 28.1 26 29C26.8 29.5 26.9 29.9 26.1 30.4C25.5 30.8 25 33.4 25 36.1L25 41 29 39C36.6 35.1 37.2 37 30 41.9L25 45.2 25 60.1C25 76 24.3 79.1 20.3 80.9C17.2 82.3 17.3 82.4 16.6 79.5Z
    M36.3 78.2C49.2 71.1 61 59.8 66.1 49.7C67.3 47.4 68.4 45.3 68.6 45.1C69.1 44.5 75 49.1 75 50.1C75 50.6 74.4 51 73.6 51C72.9 51 71.1 52.7 69.6 54.9C68.1 57 65.8 59.8 64.5 61L62.1 63.3 67.8 67C75.3 71.9 77.2 74.2 76.8 77.7C76.3 82.2 73.8 81.5 70.5 76C68.9 73.2 66.1 69.6 64.4 67.9L61.1 64.7 56.8 68.2C50.6 73.3 45.4 76.3 37.7 79.3C28.6 82.9 28.2 82.7 36.3 78.2Z
    M36 64.2C47.2 55 59 42 56.1 42C55.6 42 51.9 43.2 48 44.6C44 46 40.7 47 40.6 46.8C36.9 41.8 36.3 40 38.4 40C40.5 40 50 26.3 50 23.2C50 22.4 47.7 22 43.1 22C39.2 22 35.8 21.6 35.5 21C35.1 20.4 38.3 20 44.5 20L54 20 53.4 17.2C52.2 11.7 51.7 10.5 50.2 8.8C48.3 6.6 49.8 6.5 54.4 8.4C58.8 10.2 59.2 11.1 58.1 15.9L57.2 20 63.5 20C68.4 20 70.1 19.6 71.5 18L73.3 16.1 76.1 18.3C80.5 21.7 79.8 22 66.3 22C55.1 22 53.8 22.2 55.5 23.4L57.5 24.8 55 27.2C51.8 30.1 45 38.5 45 39.4C45 39.8 48.2 40 52.2 39.8L59.4 39.5 61.5 34.2C62.6 31.4 63.7 29 64 29C65.6 29.2 70.3 34.2 69.2 34.7C68.5 35 66.2 37.7 64.1 40.8C59.1 48.2 48.2 58.6 40.1 63.9C32.1 69 30 69.2 36 64.2Z`],
  // 子
  [1250, 526, 2, `M35.5 79.8C34.9 78.5 32.9 76.7 31 75.8L27.5 74 33.1 74C40.2 74 40 74.4 40 57.4L40 43.9 24.4 44.1C13.9 44.2 8.5 43.9 7.7 43.1C6.9 42.3 10.8 42 23.4 42L40.2 42 39.8 34.9L39.5 27.8 42.1 28.4C44.4 28.8 45.7 27.9 51 22.4C54.4 18.8 56.9 15.6 56.6 15.2C56.2 14.8 47.3 14.5 36.8 14.5C24.9 14.5 17.5 14.1 17.3 13.5C17.1 12.8 24 12.6 37.1 12.8C56 13.1 57.4 13 59.4 11.1L61.5 9.1 64.8 12.1C68.4 15.3 68.9 17 66.2 17C63.9 17 47.5 28.2 47.5 29.7C47.5 30.3 47.2 31.2 46.8 31.6C46.3 32 46 34.5 46 37.2L46 42 56.3 42C65.4 42 66.7 41.8 67.8 40C68.5 38.9 69.6 38 70.3 38C71.5 38.1 77 42.5 77 43.4C77 43.7 69.9 44.1 61.3 44.2L45.6 44.5 45.4 59.5C45.3 76.8 44.9 78.5 41 80.5C37.2 82.5 36.7 82.4 35.5 79.8Z`],
];

const nearRibbon = 'M63 281C256 270 361 283 519 341C688 405 825 457 982 458C806 458 669 398 518 344C355 284 251 274 63 282Z';
const farRibbon = 'M748 436C913 373 1069 247 1210 205C1370 150 1509 143 1562 203C1621 270 1517 325 1360 381L1266 410C1414 366 1579 298 1575 236C1572 159 1439 133 1211 207C1068 251 922 371 748 436Z';
const leftLoop = 'M509 201C342 214 182 262 124 309C30 390 270 516 602 476C626 473 650 466 674 456C534 504 291 486 165 418C17 338 132 251 509 201Z';

// Centerline traces along the ribbons for stereo front/back traveling photon glints.
const nearTrace = 'M63 281C252 272 360 283 519 343C687 405 825 457 982 458';
const farTrace = 'M748 436C915 372 1069 249 1210 206C1390 144 1565 148 1568 220C1571 292 1455 349 1266 410';
const leftTrace = 'M509 201C332 218 168 266 120 315C44 394 275 504 656 462';

const bubbles = [
  [384, 190, 10.2, 10.6], [262.8, 524, 22.6, 24], [1455, 536, 11.8, 12.6],
];
// Split micro-beads into far dust (slower parallax) and mid-near sparks (brighter shimmer).
const farBeads = [
  [25, 452, 4], [79, 197, 3.6], [251.5, 105, 3.5],
  [386, 595, 4.7], [396.4, 438, 4.2], [1533, 437, 3.8],
];
const nearBeads = [
  [118, 600, 7.3], [305.7, 361, 9.7], [303.8, 726, 7.2],
  [436, 667, 5.3], [1603.5, 388, 7.2], [1626, 173, 6.2],
];

let instance = 0;

export function renderBrandLogo({ idPrefix = 'lutie-logo', variant = 'hero', className = 'title__logo' } = {}) {
  const id = String(idPrefix).replace(/[^a-z0-9_-]/gi, '-') + '-' + ++instance;
  const classes = String(className).replace(/[^a-z0-9_ -]/gi, '');
  const hero = variant !== 'mark';
  const paint = name => 'url(#' + id + '-' + name + ')';
  const drop = (x, y, rx, ry) =>
    `<use href="#${id}-drop" transform="translate(${x} ${y}) scale(${rx} ${ry})"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${hero ? '0 0 1653 753' : '454 142 1050 302'}"
    class="${classes} brand-logo" role="img" aria-label="Lutie · 光与水的孩子" focusable="false">
    <title>Lutie · 光与水的孩子</title>
    <defs>
      <linearGradient id="${id}-ink" x2=".15" y2="1">
        <stop stop-color="#ffffff" stop-opacity=".69"/><stop offset=".26" stop-color="#dcf7ff" stop-opacity=".87"/>
        <stop offset=".62" stop-color="#97e4f8" stop-opacity=".6"/>
        <stop offset=".94" stop-color="#ccf6ff" stop-opacity=".9"/><stop offset="1" stop-color="#a3dcec" stop-opacity=".67"/>
      </linearGradient>
      <linearGradient id="${id}-facet" x2=".75" y2="1">
        <stop stop-color="#d5f3ff" stop-opacity=".29"/><stop offset=".14" stop-color="#f4fcff"/>
        <stop offset=".42" stop-color="#e0f4ff" stop-opacity=".67"/><stop offset=".76" stop-color="#8fc5e5" stop-opacity=".09"/>
        <stop offset="1" stop-color="#e5fbff" stop-opacity=".93"/>
      </linearGradient>
      <linearGradient id="${id}-sheen" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#9beeff" stop-opacity="0"/>
        <stop offset=".34" stop-color="#c4f6ff" stop-opacity=".26"/>
        <stop offset=".48" stop-color="#ffffff" stop-opacity=".94"/>
        <stop offset=".54" stop-color="#e4fcff" stop-opacity=".68"/>
        <stop offset=".68" stop-color="#a8ecff" stop-opacity=".20"/>
        <stop offset="1" stop-color="#9beeff" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${id}-caption" x2=".15" y2="1">
        <stop stop-color="#d6f3f7"/><stop offset=".52" stop-color="#96d8eb"/><stop offset="1" stop-color="#a7e4f1"/>
      </linearGradient>
      <linearGradient id="${id}-ribbon" x1="0" x2="1">
        <stop stop-color="#d9faff" stop-opacity=".92"/><stop offset=".13" stop-color="#99dfef" stop-opacity=".72"/>
        <stop offset=".34" stop-color="#80cfe8" stop-opacity=".18"/><stop offset=".65" stop-color="#c3f4ff" stop-opacity=".8"/>
        <stop offset="1" stop-color="#82cee9" stop-opacity=".12"/>
      </linearGradient>
      <linearGradient id="${id}-orbit" x1="0" x2="1">
        <stop stop-color="#83d4ea" stop-opacity=".08"/><stop offset=".34" stop-color="#b7f4ff" stop-opacity=".56"/>
        <stop offset=".68" stop-color="#a9efff" stop-opacity=".28"/><stop offset=".96" stop-color="#a6e7fa" stop-opacity=".92"/>
        <stop offset="1" stop-color="#5cbedc" stop-opacity=".48"/>
      </linearGradient>
      <linearGradient id="${id}-line">
        <stop stop-color="#a0e0f1" stop-opacity="0"/><stop offset=".20" stop-color="#9fdce9"/>
        <stop offset=".423" stop-color="#cef7fd"/><stop offset=".45" stop-color="#93dfee" stop-opacity=".04"/>
        <stop offset=".507" stop-color="#93dfee" stop-opacity=".04"/><stop offset=".535" stop-color="#cef7fd"/>
        <stop offset=".76" stop-color="#a8dfed"/><stop offset="1" stop-color="#a8dfed" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="${id}-halo">
        <stop stop-color="#aff6ff" stop-opacity=".62"/><stop offset=".26" stop-color="#54d9fb" stop-opacity=".34"/>
        <stop offset=".63" stop-color="#45cbea" stop-opacity=".09"/><stop offset="1" stop-color="#5ed9fa" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${id}-sphere" cx="47%" cy="40%" r="61%">
        <stop stop-color="#376b88" stop-opacity=".38"/><stop offset=".56" stop-color="#2784a6" stop-opacity=".7"/>
        <stop offset=".8" stop-color="#78d8f2" stop-opacity=".87"/><stop offset=".94" stop-color="#d9faff"/>
        <stop offset="1" stop-color="#71cfeb" stop-opacity=".86"/>
      </radialGradient>
      <filter id="${id}-glow" filterUnits="objectBoundingBox" x="-30%" y="-24%" width="160%" height="148%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="blur"/><feFlood flood-color="#70cde9" flood-opacity=".44"/>
        <feComposite in2="blur" operator="in" result="glow"/>
        <feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
      <clipPath id="${id}-wordclip">
        ${letters.map(l => `<path d="${l.body}" clip-rule="evenodd"/>`).join('')}
      </clipPath>
      <g id="${id}-drop">
        <circle r="1" fill="${paint('sphere')}"/>
        <path d="M-.91 .15C-1-.41-.62-.89-.12-.96C-.36-.81-.65-.67-.72-.38Z" fill="#e5faff"/>
        <path d="M-.86 .48C-.55 .72-.15 .7.59 .32C.38 .77.18 .94-.19 .96C-.5 .94-.72 .77-.86 .48Z" fill="#b4f1fb" opacity=".87"/>
        <path d="M.29 .83Q.55 .48.88 .32Q.81 .66.55 .82Z" fill="#edfeff"/>
        <path d="M-.58-.79C-.47-.53-.46-.27-.6 .08C-.42 .27-.22 .58-.14 .84M-.86 .42C-.3 .1.02 .02.72-.1"
          fill="none" stroke="#c4f6ff" stroke-width=".027" opacity=".61"/>
        <ellipse cx=".37" cy="-.56" rx=".11" ry=".16" transform="rotate(-31 .37 -.56)" fill="#f7fdff"/>
        <circle cx="-.29" cy="-.82" r=".065" fill="white"/>
      </g>
    </defs>

    ${hero ? `<g class="bl-depth bl-depth--far">
      <g class="bl-orbit bl-orbit--back" fill="${paint('orbit')}">
        <path class="bl-orbit__loop" d="${leftLoop}" fill="${paint('ribbon')}"/>
        <path class="bl-orbit__far" d="${farRibbon}"/>
        <path class="bl-orbit__arc" d="M183 282C39 340 96 421 269 459C110 417 46 350 183 282Z" fill="${paint('ribbon')}"/>
        <path class="bl-orbit__arc" d="M1535 181C1621 223 1580 273 1513 308C1574 271 1612 227 1535 181Z" opacity=".46"/>
        <path class="bl-glint bl-glint--far" d="${farTrace}" pathLength="100"
          fill="none" stroke="#dcf9ff" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="9 116" opacity=".42"/>
        <path class="bl-glint bl-glint--loop" d="${leftTrace}" pathLength="100"
          fill="none" stroke="#dcf9ff" stroke-width="1.25" stroke-linecap="round" stroke-dasharray="8 118" opacity=".34"/>
      </g>
      <g class="bl-beads bl-beads--far">
        ${farBeads.map(([x, y, r], i) => `<g class="bl-bead bl-bead--f${i}" style="--cx:${x}px;--cy:${y}px;--i:${i}">${drop(x, y, r, r)}</g>`).join('')}
      </g>
    </g>

    <g class="bl-depth bl-depth--mid bl-sub">
      <path class="bl-divider" d="M377 485L1479 483.9V485.3L377 485.4Z" fill="${paint('line')}"/>
      <g class="bl-center-star">
        <ellipse class="bl-center-star__halo" cx="906.6" cy="485" rx="31" ry="28" fill="${paint('halo')}"/>
        <path d="M906.6 463C908 480 910 483 930 485C911 486 909 488 906.6 506C905 488 902 486 883 485C902 484 905 480 906.6 463Z" fill="#c7f3fb"/>
      </g>
      <g class="bl-caption" fill="${paint('caption')}">
        ${caption.map(([x, y, ring, path], i) => `<g class="bl-char bl-char--${i}" style="--ring:${ring};--i:${i}"><path transform="translate(${x} ${y})" d="${path}"/></g>`).join('')}
      </g>
    </g>` : ''}

    <g class="bl-depth bl-depth--mid bl-wordmark">
      ${letters.map((l, i) => `<g class="bl-letter bl-letter--${i}" data-letter="${l.key}" style="--i:${i};--cx:${l.cx}px;--cy:${l.cy}px">
        <path class="bl-letter__body" d="${l.body}" fill="${paint('ink')}" fill-rule="evenodd"
          stroke="rgba(240,253,255,.78)" stroke-width=".85" stroke-linejoin="round" filter="${paint('glow')}"/>
        <g class="bl-letter__facet" fill="${paint('facet')}">${l.facets.map(d => `<path d="${d}"/>`).join('')}</g>
      </g>`).join('')}
      <g class="bl-sheen-layer" clip-path="url(#${id}-wordclip)" aria-hidden="true">
        <g class="bl-sheen-track">
          <rect x="-420" y="130" width="320" height="350" transform="skewX(-24)" fill="${paint('sheen')}"/>
        </g>
      </g>
    </g>

    ${hero ? `<g class="bl-depth bl-depth--near">
      <g class="bl-hero-star brand-logo__star">
        <ellipse class="bl-hero-star__halo" cx="192.5" cy="281.5" rx="66" ry="67" fill="${paint('halo')}"/>
        <path class="bl-hero-star__core" d="M192.5 82C193.8 257 193 273 202 277C209 280 238 280 325 281.5C226 282.5 205.5 283 200.5 287C193.8 293 194 312 192.5 446C191.3 309 191.6 293 185 287.5C180 283.1 160 282.7 63 281.6C163 280.2 181 280.2 186.4 275.4C191.7 270 191.5 250 192.5 82Z" fill="#e9faff"/>
      </g>
    </g>` : ''}

    <g class="${hero ? 'bl-depth bl-depth--near ' : ''}bl-drop-crown">
      <ellipse class="bl-drop-aura brand-logo__aura" cx="1211" cy="205.5" rx="83" ry="96" fill="${paint('halo')}"/>
      <ellipse class="bl-drop-ripple bl-drop-ripple--1" cx="1211" cy="205.5" rx="30" ry="33" fill="none" stroke="#dafaff" stroke-width="1.6"/>
      <ellipse class="bl-drop-ripple bl-drop-ripple--2" cx="1211" cy="205.5" rx="30" ry="33" fill="none" stroke="#9be9ff" stroke-width="1.1"/>
      <g class="bl-drop-orb">
        ${drop(1211, 205.5, 28.2, 32.2)}
        <path d="M1193 221Q1200 229 1206 218Q1208 229 1211 237Q1197 235 1193 221Z" fill="#eaffff" opacity=".85"/>
      </g>
      <g class="bl-drop-foam brand-logo__foam" fill="#b4e7f3">
        <g class="bl-foam bl-foam--a">
          <circle cx="1242" cy="161" r="1.35"/><circle cx="1255" cy="138" r="3.2"/>
        </g>
        <g class="bl-foam bl-foam--b">
          <circle cx="1248" cy="157" r="2"/><circle cx="1223" cy="53" r="2" opacity=".68"/>
        </g>
      </g>
    </g>

    ${hero ? `<g class="bl-depth bl-depth--near">
      <g class="bl-orbit bl-orbit--front">
        <path class="bl-orbit__near" d="${nearRibbon}" fill="${paint('ribbon')}"/>
        <path class="bl-glint bl-glint--near brand-logo__glint" d="${nearTrace}"
          pathLength="100" fill="none" stroke="#eafaff" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="8 112" opacity=".42"/>
      </g>
      <g class="bl-bubbles">
        ${bubbles.map(([x, y, rx, ry], i) => `<g class="bl-bubble brand-logo__bubble brand-logo__bubble--${i + 1}" style="--cx:${x}px;--cy:${y}px;--i:${i}">${drop(x, y, rx, ry)}</g>`).join('')}
      </g>
      <g class="bl-beads bl-beads--near">
        ${nearBeads.map(([x, y, r], i) => `<g class="bl-bead bl-bead--n${i}" style="--cx:${x}px;--cy:${y}px;--i:${i}">${drop(x, y, r, r)}</g>`).join('')}
      </g>
    </g>` : ''}
  </svg>`;
}
