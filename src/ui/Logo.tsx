import { View } from "react-native";
import { SvgAst, parse } from "react-native-svg";
import { useTheme } from "./theme";

/* The brand's own drawing (Targetolog-navy.svg and Targetolog-oq.svg are one shape in two inks), cut to its edges. */
const RATIO = 612 / 120;
const drawing = parse('<svg xmlns="http://www.w3.org/2000/svg" viewBox="149 340 612 120"><defs><linearGradient id="tg-ink"><stop offset="0" stop-color="#4359FA"/><stop offset="1" stop-color="#655CFF"/></linearGradient><linearGradient id="tg-arrow"><stop offset="0" stop-color="#3B4FE0" stop-opacity=".5"/><stop offset=".72" stop-color="#5075F7"/><stop offset="1" stop-color="#22D3EE"/></linearGradient></defs><g fill="currentColor"><path fill-rule="evenodd" d="M149.5 345.7H209V359.6H187.5V403H171.3V359.6H149.5Z M243 359H260L257 381L260 403H243L242 394C238 400 231 404 222 404C210 404 202 395 202 381S210 358 222 358C231 358 238 362 242 368ZM243 381C240 374 235 370 228 370C222 370 218 374 218 381S222 392 228 392C235 392 240 388 243 381Z M263 359H279L281 370Q286 356 302 358V372Q282 367 282 383V403H266V374Z M343 359H358.5V395C358.5 409 347 417 328 417C320 417 312 415 307 411V400C313 404 320 406 327 406C337 406 343 402 343 395V391C339 396 333 398 325 398C312 398 303 390 303 378S312 358 325 358C333 358 339 361 343 366ZM343 378C340 372 335 369 329 369C323 369 319 372 319 378S323 388 329 388C335 388 340 384 343 378Z M415 385H380C382 394 399 395 413 388V399C407 402 399 404 390 404C374 404 363 395 363 381C363 367 374 358 390 358C406 358 415 368 415 385ZM379 376H400C398 367 382 366 379 376Z M414.5 364L423 360L430 347.5H439V359H457.5V371H439V385Q439 396 458 390V401C453 403 448 404 442 404Q423 404 423 387V371H414.5Z M459 381C459 367 470 358 487 358S515 367 515 381S504 404 487 404S459 395 459 381ZM475 381C475 388 480 392.5 487 392.5S499 388 499 381S494 369.5 487 369.5S475 374 475 381Z M519.7 344.2H535.6V403H519.7Z"/><path fill-rule="evenodd" transform="translate(81.5 0)" d="M459 381C459 367 470 358 487 358S515 367 515 381S504 404 487 404S459 395 459 381ZM475 381C475 388 480 392.5 487 392.5S499 388 499 381S494 369.5 487 369.5S475 374 475 381Z"/><path fill-rule="evenodd" transform="translate(296 0)" d="M343 359H358.5V395C358.5 409 347 417 328 417C320 417 312 415 307 411V400C313 404 320 406 327 406C337 406 343 402 343 395V391C339 396 333 398 325 398C312 398 303 390 303 378S312 358 325 358C333 358 339 361 343 366ZM343 378C340 372 335 369 329 369C323 369 319 372 319 378S323 388 329 388C335 388 340 384 343 378Z"/></g><path fill-rule="evenodd" fill="url(#tg-arrow)" d="M240 459Q480 456 719.7 436L719 427.8L743 437L721 450.7L720.2 442.3Q480 461 240 459.7Z"/><circle fill="#22D3EE" cx="668.3" cy="394.8" r="9"/><path fill-rule="evenodd" transform="translate(478 0)" fill="url(#tg-ink)" d="M243 359H260L257 381L260 403H243L242 394C238 400 231 404 222 404C210 404 202 395 202 381S210 358 222 358C231 358 238 362 242 368ZM243 381C240 374 235 370 228 370C222 370 218 374 218 381S222 392 228 392C235 392 240 388 243 381Z"/><path fill-rule="evenodd" fill="#655CFF" d="M743.4 358.5Q751.3 361.3 759.2 358.5V403H743.4Z"/><ellipse cx="751.3" cy="347.6" rx="9" ry="7.6" fill="#655CFF"/></svg>');

/* Its ".ai" ending alone (Targetolog-ai.svg), the same shape as the app's icon. */
const MARK_RATIO = 102 / 65;
const ending = parse('<svg xmlns="http://www.w3.org/2000/svg" viewBox="659 339.5 102 65"><defs><linearGradient id="tg-mark"><stop offset="0" stop-color="#4359FA"/><stop offset="1" stop-color="#655CFF"/></linearGradient></defs><circle fill="#22D3EE" cx="668.3" cy="394.8" r="9"/><path fill-rule="evenodd" transform="translate(478 0)" fill="url(#tg-mark)" d="M243 359H260L257 381L260 403H243L242 394C238 400 231 404 222 404C210 404 202 395 202 381S210 358 222 358C231 358 238 362 242 368ZM243 381C240 374 235 370 228 370C222 370 218 374 218 381S222 392 228 392C235 392 240 388 243 381Z"/><path fill-rule="evenodd" fill="#655CFF" d="M743.4 358.5Q751.3 361.3 759.2 358.5V403H743.4Z"/><ellipse cx="751.3" cy="347.6" rx="9" ry="7.6" fill="#655CFF"/></svg>');

/** The full name with its arrow: navy on a light page, white on a dark one. */
export function Logo({ width = 240 }: { width?: number }) {
  const { dark } = useTheme();
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="targetolog.ai">
      <SvgAst ast={drawing} override={{ width, height: width / RATIO, color: dark ? "#FFFFFF" : "#0B1033" }} />
    </View>
  );
}

/** The short mark on a tile, where the full name would not fit. Decoration: whatever stands beside it is what is read out. */
export function LogoMark({ size = 46 }: { size?: number }) {
  const { c } = useTheme();
  const width = size * 0.72;
  return (
    <View accessible={false} style={{ width: size, height: size, borderRadius: size / 2.875, backgroundColor: c.card, alignItems: "center", justifyContent: "center" }}>
      <SvgAst ast={ending} override={{ width, height: width / MARK_RATIO }} />
    </View>
  );
}
