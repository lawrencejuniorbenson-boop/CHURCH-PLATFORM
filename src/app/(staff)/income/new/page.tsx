import { FinanceEntryPage } from "../../_finance/views";

export default function Page(props: PageProps<"/income/new">) {
  return <FinanceEntryPage kind="income" searchParams={props.searchParams} />;
}
