import './ui/theme/styles';
import React from 'react';
import { HashRouter } from 'react-router-dom';
import { WorkspaceProvider } from './shell/state/context';
import { WorkspaceShell } from './shell/layout/frame';
export default function App({ account }) {
  return (
    <HashRouter>
      <WorkspaceProvider key={account.subject} account={account}>
        <WorkspaceShell />
      </WorkspaceProvider>
    </HashRouter>
  );
}
