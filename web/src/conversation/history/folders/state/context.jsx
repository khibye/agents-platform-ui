import { createContext, useContext } from 'react';

const FolderContext = createContext(null);
export const FolderProvider = FolderContext.Provider;
export const useFolders = () => useContext(FolderContext);
