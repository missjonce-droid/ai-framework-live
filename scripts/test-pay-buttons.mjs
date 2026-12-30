import { readFileSync } from "node:fs";
let pass=0, fail=0;
const ok=(c,m)=>{c?pass++:fail++; console.log((c?"PASS ":"FAIL ")+m)};
const adv=readFileSync("advertise/index.html","utf8");
const home=readFileSync("index.html","utf8");
const billing=readFileSync("static/js/af-billing.js","utf8");
const guide=readFileSync("guide/index.html","utf8");
// Verified Stripe payment links (Nicole created, checkout verified 2026-12-29)
const LINKS={
 featured:"https://buy.stripe.com/aFa00jc2bc2he164NT0Jq0f",
 sponsored:"https://buy.stripe.com/28EcN56HR6HX0agcgl0Jq0e",
 verified:"https://buy.stripe.com/fZu8wPc2b2rH7CIgwB0Jq0d",
 pro:"https://buy.stripe.com/14A9ATeajaYdbSY1BH0Jq0i",
 business:"https://buy.stripe.com/3cI14naY71nD8GMgwB0Jq0h",
 agency:"https://buy.stripe.com/aFa6oH5DN8Q53msgwB0Jq0g",
};
for(const k of ["featured","sponsored","verified"]) ok(adv.includes(LINKS[k]),"advertise Stripe link "+k);
ok(!adv.includes("Checkout links are being finalized"),"advertise checkout-finalizing note removed");
ok(!home.includes('href="#pricing">Subscribe'),"homepage subscribe not anchor scroll");
for(const k of ["pro","business","agency"]){
 ok(home.includes(LINKS[k]),"homepage Stripe link "+k);
 ok(billing.includes(LINKS[k]),"billing fallback Stripe link "+k);
}
ok(!billing.includes("Sign in first"),"billing has no sign-in gate");
ok(!billing.includes("removeAttribute(\"href\")"),"billing never strips subscribe href");
ok(!home.includes("Checkout is being finalized"),"homepage checkout-finalizing note removed");
ok(guide.includes("mailto:hello@ai-framework.io?subject=Guide%20order"),"guide mailto kept (no guide link yet)");
console.log(`\n${pass}/${pass+fail} pass`);
process.exit(fail?1:0);
