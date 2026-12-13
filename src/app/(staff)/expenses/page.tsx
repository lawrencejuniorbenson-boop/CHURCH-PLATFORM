import type { Metadata } from "next";
import { FinanceListPage } from "../_finance/views";

export const metadata: Metadata = { title: "Expenses · Church Platform" };

export default function Page(props: PageProps<"/expenses">) {
  return <FinanceListPage kind="expense" searchParams={props.searchParams} />;
}
