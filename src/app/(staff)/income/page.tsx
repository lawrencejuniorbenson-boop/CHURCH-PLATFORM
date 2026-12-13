import type { Metadata } from "next";
import { FinanceListPage } from "../_finance/views";

export const metadata: Metadata = { title: "Income · Church Platform" };

export default function Page(props: PageProps<"/income">) {
  return <FinanceListPage kind="income" searchParams={props.searchParams} />;
}
