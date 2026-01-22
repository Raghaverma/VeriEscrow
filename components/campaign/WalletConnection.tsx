'use client';

import React from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Wallet, LogOut } from 'lucide-react';

export function WalletConnection() {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { disconnect } = useDisconnect();

  const handleConnect = () => {
    connect({ connector: injected() });
  };

  if (isConnected && address) {
    return (
      <div className="flex items-center gap-3">
        <Badge variant="success">
          Connected: {address.slice(0, 6)}...{address.slice(-4)}
        </Badge>
        <Button onClick={() => disconnect()} variant="ghost" size="sm">
          <LogOut className="w-4 h-4" strokeWidth={1.5} />
        </Button>
      </div>
    );
  }

  return (
    <Button onClick={handleConnect} variant="primary" size="md">
      <Wallet className="w-4 h-4 mr-2" strokeWidth={1.5} />
      Connect Wallet
    </Button>
  );
}
