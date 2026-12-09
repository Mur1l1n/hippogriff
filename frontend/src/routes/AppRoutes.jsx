import { Navigate, Route, Routes } from "react-router-dom";
import { HomePage } from "../features/home/HomePage";
import { NetworkWorkspace } from "../features/workspace/NetworkWorkspace";
import { SubnetworkDetails } from "../features/workspace/SubnetworkDetails";
import { WorkspacePage } from "../features/workspace/WorkspacePage";

export function AppRoutes({
  user,
  subnetworks,
  saveMessage,
  onRequestLogin,
  onSave,
  onUpdate,
  onDelete,
}) {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="/calculations"
        element={
          <NetworkWorkspace
            user={user}
            saveMessage={saveMessage}
            onRequestLogin={onRequestLogin}
            onSave={onSave}
          />
        }
      />
      <Route
        path="/workspace"
        element={
          <WorkspacePage
            user={user}
            onRequestLogin={onRequestLogin}
          />
        }
      />
      <Route
        path="/subnetworks"
        element={
          <SubnetworkDetails
            user={user}
            subnetworks={subnetworks}
            saveMessage={saveMessage}
            onRequestLogin={onRequestLogin}
            onUpdate={onUpdate}
            onDelete={onDelete}
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
