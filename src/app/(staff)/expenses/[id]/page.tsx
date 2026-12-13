import { FinanceEntryPage } from "../../_finance/views";

export default function Page(props: PageProps<"/expenses/[id]">) {
  return <FinanceEntryPage kind="expense" params={props.params} />;
}
