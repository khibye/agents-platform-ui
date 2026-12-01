import { useState } from 'react';

export function useConversationSearch() {
  const [searching, setSearching] = useState(false);
  const [query, filter] = useState('');

  function closeSearch() {
    setSearching(false);
    filter('');
  }

  return { searching, query, filter, closeSearch, startSearch: () => setSearching(true) };
}
