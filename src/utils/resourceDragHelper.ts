export const RESOURCE_DRAG_MIME = 'application/x-task-planner-resource-id';

export function getDraggedResourceId(e: React.DragEvent): string | null {
  return e.dataTransfer.getData(RESOURCE_DRAG_MIME) || null;
}

export function hasDraggedResource(e: React.DragEvent): boolean {
  return Array.from(e.dataTransfer.types).includes(RESOURCE_DRAG_MIME);
}
