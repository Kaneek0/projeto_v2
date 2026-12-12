import React, { Suspense, lazy } from 'react';

const AddInventoryModal = lazy(() => import('./modals/AddInventoryModal'));
const EditUmaModal = lazy(() => import('./modals/EditUmaModal'));
const EditCardModal = lazy(() => import('./modals/EditCardModal'));
const BulkEditCardsModal = lazy(() => import('./modals/BulkEditCardsModal'));
const BulkEditUmasModal = lazy(() => import('./modals/BulkEditUmasModal'));
const TransferInventoryModal = lazy(() => import('./modals/TransferInventoryModal'));
const ClearInventoryModal = lazy(() => import('./modals/ClearInventoryModal'));
const ParentEditorModal = lazy(() => import('./modals/ParentEditorModal'));

export default function InventoryModals(props) {
  return (
    <Suspense fallback={null}>
      {props.isAddModalOpen && <AddInventoryModal {...props} />}
      {props.editingUma && <EditUmaModal {...props} />}
      {props.editingCard && props.editingCardMaster && <EditCardModal {...props} />}
      {props.isBulkEditCardsOpen && <BulkEditCardsModal {...props} />}
      {props.isBulkEditUmasOpen && <BulkEditUmasModal {...props} />}
      {props.isTransferModalOpen && <TransferInventoryModal {...props} />}
      {props.isClearInventoryModalOpen && <ClearInventoryModal {...props} />}
      {props.parentModalState && <ParentEditorModal {...props} />}
    </Suspense>
  );
}
