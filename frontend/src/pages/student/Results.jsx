import { useApi } from "../../hooks/useApi";
import { Async } from "../../components/ui";
import { ResultsView } from "../../components/ui/Views";

export default function Results() {
  const q = useApi("/marks/my");
  const p = useApi("/profile");
  return <Async q={q}>{({ items }) => <ResultsView items={items} student={p.data?.profile} printable />}</Async>;
}
