import { ensureSeeded } from "./service";

async function main() {
  await ensureSeeded();
  console.log("NPN Attendance Payroll seed completed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
