import { FinanceEntryPage } from "../../_finance/views";

export default function Page(props: PageProps<"/expenses/new">) {
  return <FinanceEntryPage kind="expense" searchParams={props.searchParams} />;
}
