import { FinanceEntryPage } from "../../_finance/views";

export default function Page(props: PageProps<"/income/[id]">) {
  return <FinanceEntryPage kind="income" params={props.params} />;
}
