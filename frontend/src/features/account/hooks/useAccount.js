import { useEffect, useState } from "react";
import {
  deleteSubnetwork,
  getCurrentUser,
  getSubnetworks,
  loginUser,
  logoutUser,
  registerUser,
  saveSubnetwork,
  updateSubnetwork,
} from "../services/accountService.js";

export function useAccount() {
  const [user, setUser] = useState(null);
  const [subnetworks, setSubnetworks] = useState([]);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((authenticatedUser) => active && setUser(authenticatedUser))
      .catch((error) => {
        if (active && error.status !== 401) setSaveMessage(error.message);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setSubnetworks([]);
      return undefined;
    }

    let active = true;
    getSubnetworks()
      .then((items) => active && setSubnetworks(items))
      .catch((error) => active && setSaveMessage(error.message));

    return () => {
      active = false;
    };
  }, [user]);

  const authenticate = async (credentials, mode) => {
    setSaveMessage("");
    const authenticatedUser =
      mode === "register"
        ? await registerUser(credentials)
        : await loginUser(credentials);
    setUser(authenticatedUser);
    return authenticatedUser;
  };

  const save = async (configuration) => {
    setSaveMessage("");
    try {
      await saveSubnetwork(configuration);
      setSubnetworks(await getSubnetworks());
      setSaveMessage("Configuração salva na sua conta.");
    } catch (error) {
      setSaveMessage(error.message);
    }
  };

  const update = async (id, configuration) => {
    setSaveMessage("");
    try {
      await updateSubnetwork(id, configuration);
      setSubnetworks(await getSubnetworks());
      setSaveMessage("Sub-rede atualizada.");
    } catch (error) {
      setSaveMessage(error.message);
      throw error;
    }
  };

  const remove = async (id) => {
    setSaveMessage("");
    try {
      await deleteSubnetwork(id);
      setSubnetworks(await getSubnetworks());
      setSaveMessage("Sub-rede removida.");
    } catch (error) {
      setSaveMessage(error.message);
    }
  };

  const logout = async () => {
    setSaveMessage("");
    try {
      await logoutUser();
      setUser(null);
    } catch (error) {
      setSaveMessage(error.message);
    }
  };

  return {
    user,
    subnetworks,
    saveMessage,
    authenticate,
    save,
    update,
    remove,
    logout,
  };
}
