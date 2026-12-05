import { CollectionListNotice, CreateCollectionLink } from "@/features/collection-management";
import { MyPoemsPage } from "@/features/poem-management";
import { WorkBoard } from "@/features/work-ordering";

// The three features never import each other: the route composes them through MyPoemsPage's slots (drag-and-drop-ordering D3).
export default function MyPoemsRoutePage() {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <MyPoemsPage notices={<CollectionListNotice />} actions={<CreateCollectionLink />} board={<WorkBoard />} />
    </main>
  );
}
