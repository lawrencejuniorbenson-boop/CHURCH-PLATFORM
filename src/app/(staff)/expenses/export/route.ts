import { exportCsv } from "../../_finance/export";

export async function GET(request: Request) {
  return exportCsv("expense", request);
}
