import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import {
  validate,
  options,
  other,
  questionsFor,
} from "../src/app/survey-form/questions.ts";
const a = {
  name: "Test Participant",
  status: options(1)[3],
  city: "Vadodara",
  games: ["None"],
  player: "Non-gamer",
  history: options(9)[4],
  interest: "Not interested",
  roles: ["Not interested"],
  consent: options(16)[1],
  phone: "9876543210",
  lan: ["BGMI"],
  department: "ignored",
};
assert.deepEqual(validate(a).errors, {});
for (const name of [undefined, "", "   ", "a".repeat(121)]) {
  assert.ok(validate({ ...a, name }, 0).errors.name);
  assert.ok(validate({ ...a, name }).errors.name);
}
assert.equal(
  validate({ ...a, name: "  Test Participant  " }).clean.name,
  a.name,
);
for (const k of ["consent", "history", "lan", "department"])
  assert.ok(!validate(a).clean[k]);
assert.ok(validate({ ...a, games: ["None", "BGMI"] }).errors.games);
assert.ok(validate({ ...a, games: [other] }).errors.games);
assert.ok(!validate({ ...a, status: options(1)[1] }).errors.institution);
assert.equal(
  validate({ ...a, status: options(1)[0] }).clean.institution,
  "Parul University",
);
const minimal = {
  name: a.name,
  status: a.status,
  city: a.city,
  games: a.games,
};
assert.deepEqual(validate(minimal).errors, {});
const student = {
  ...minimal,
  status: options(1)[0],
  department: "Engineering",
  year: "First Year",
};
assert.deepEqual(validate(student).errors, {});
for (const key of Object.keys(student))
  assert.ok(validate({ ...student, [key]: undefined }).errors[key]);
assert.deepEqual(
  questionsFor(student)
    .slice(0, 4)
    .map((q) => q.key),
  ["name", "status", "department", "year"],
);
assert.equal(questionsFor({ ...student, status: options(1)[1] }).length, 15);
assert.equal(
  questionsFor({ ...minimal, interest: "Not interested" }).at(-1).key,
  "notes",
);
for (const phone of [undefined, "", "   "]) {
  const input = { ...minimal, phone };
  assert.deepEqual(validate(input, 0).errors, {});
  assert.deepEqual(validate(input).errors, {});
  assert.ok(!("phone" in validate(input).clean));
}
assert.ok(validate({ ...minimal, phone: "123" }).errors.phone);
assert.ok(!validate({ ...a, interest: options(10)[0] }).errors.travel);
assert.equal(validate(a).clean.phone, "+919876543210");
const db = new PGlite();
await db.exec(
  "create role anon; create role authenticated; create role service_role bypassrls;",
);
await db.exec(
  await readFile(
    "supabase/migrations/20261224051657_gaming_survey.sql",
    "utf8",
  ),
);
await db.exec(
  await readFile(
    "supabase/migrations/20261224061310_require_survey_name.sql",
    "utf8",
  ),
);
await db.exec("set role service_role");
for (const name of [null, "", "  "]) {
  await assert.rejects(
    db.query("insert into gaming_survey(answers,full_name) values ('{}',$1)", [
      name,
    ]),
    /constraint/,
  );
}
await db.query(
  "insert into gaming_survey(answers,full_name) values ($1,$2) returning id",
  [validate(a).clean, a.name],
);
await db.exec("update gaming_survey set synced=true");
for (const role of ["anon", "authenticated"]) {
  await db.exec("set role " + role);
  await assert.rejects(
    db.query("select * from gaming_survey"),
    /permission denied/,
  );
}
await db.close();
console.log("Survey validation and database permissions passed");

const access = new PGlite();
await access.exec(
  "create role anon; create role authenticated; create role service_role bypassrls;",
);
await access.exec(
  await readFile(
    "supabase/migrations/20261224061807_survey_admins.sql",
    "utf8",
  ),
);
await access.exec(
  "insert into survey_admins(email,is_owner) values('owner@example.org',true)",
);
await assert.rejects(
  access.exec(
    "insert into survey_admins(email,is_owner) values('second@example.org',true)",
  ),
);
await access.exec("set role service_role");
await access.exec(
  "insert into survey_admins(email) values('admin@example.org')",
);
await assert.rejects(access.exec("delete from survey_admins where is_owner"));
await access.exec("delete from survey_admins where not is_owner");
assert.equal(
  (await access.query("select * from survey_admins")).rows.length,
  1,
);
for (const role of ["anon", "authenticated"]) {
  await access.exec("set role " + role);
  await assert.rejects(
    access.query("select * from survey_admins"),
    /permission denied/,
  );
  await assert.rejects(
    access.exec("insert into survey_admins(email) values('bad@example.org')"),
    /permission denied/,
  );
}
await access.close();
console.log("Admin isolation and owner protection passed");

const { browserIssue, handoff, instagramIPhone, instagramIOS } = await import(
  "../src/app/survey-form/browser-check.ts"
);
const safari =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";
assert.equal(instagramIPhone(safari + " Instagram 410.1"), true);
for (const agent of [
  safari,
  "Android Instagram",
  "iPad Instagram",
  "iPhone CriOS/129",
  "iPhone WhatsApp",
]) {
  assert.equal(instagramIPhone(agent), false);
}
assert.equal(instagramIOS(safari + " Instagram 410.1"), true);
assert.equal(instagramIOS("iPhone AppleWebKit Instagram"), true);
for (const agent of [
  safari,
  safari + " CriOS/129",
  "Android Instagram",
  "iPhone WhatsApp",
]) {
  assert.equal(instagramIOS(agent), false);
}
const storage = new Map();
const getStore = () => ({
  setItem: (k, v) => storage.set(k, v),
  getItem: (k) => storage.get(k),
  removeItem: (k) => storage.delete(k),
});
assert.equal(browserIssue(getStore), "");
assert.equal(storage.size, 0);
const origin = "https://example.org";
assert.equal(handoff(safari, origin), null);
assert.equal(
  handoff(safari + " Instagram 410.1", origin),
  "x-safari-https://example.org/survey-form",
);
assert.equal(
  handoff("iPhone WhatsApp", origin, true),
  "x-safari-https://example.org/survey-form/dashboard",
);
assert.match(
  handoff("Android; wv) Instagram", origin),
  /^intent:\/\/example.org\/survey-form#Intent;scheme=https;/,
);
assert.equal(handoff("Android Chrome Safari", origin), null);
assert.match(
  browserIssue(() => {
    throw Error();
  }),
  /storage/,
);
assert.match(
  browserIssue(() => ({ ...getStore(), getItem: () => null })),
  /storage/,
);
console.log("Browser readiness checks passed");
const { safariAuthDomain } = await import(
  "../src/app/survey-form/browser-check.ts"
);
assert.equal(safariAuthDomain(safari, origin, "example.org"), "example.org");
assert.equal(safariAuthDomain(safari, origin), undefined);
assert.equal(
  safariAuthDomain(safari, origin, "preview.example.org"),
  undefined,
);
for (const agent of [
  safari + " Instagram",
  safari + " CriOS/129",
  "Android Chrome/130 Safari/537",
  "Android; wv) Instagram",
  "Macintosh Version/18 Safari/604",
]) {
  assert.equal(safariAuthDomain(agent, origin, "example.org"), undefined);
}
