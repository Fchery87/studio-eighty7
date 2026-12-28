import React, { useState } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import Listen from './components/Listen';
import Services from './components/Services';
import Albums from './components/Albums';
import About from './components/About';
import AiOracle from './components/AiOracle';
import Contact from './components/Contact';
import Footer from './components/Footer';
import { PlayerProvider } from './components/player/PlayerProvider';
import { useRemote } from './components/useRemote';
import { SECTIONS } from './constants';
import { fetchAlbums, fetchServices } from './services/wordpressService';

const App: React.FC = () => {
  const [services, retryServices] = useRemote(fetchServices);
  const [remoteAlbums] = useRemote(fetchAlbums);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [serviceFocusRequest, setServiceFocusRequest] = useState(0);
  const [isSending, setIsSending] = useState(false);

  // Records are optional, so a failed load hides the section instead of showing an error
  const albums = remoteAlbums.status === 'ready' ? remoteAlbums.data : [];

  const sections = SECTIONS.filter(
    (section) => section.id !== 'records' || albums.length > 0
  );

  const bookService = (title: string) => {
    if (isSending) return;
    setSelectedService(title);
    setServiceFocusRequest((request) => request + 1);
  };

  return (
    <PlayerProvider>
      <div className="min-h-screen bg-walnut text-bone font-sans selection:bg-amber selection:text-walnut">
        <Header sections={sections} />
        <main>
          <Hero />
          <Listen />
          <Services services={services} onRetry={retryServices} onBook={bookService} disabled={isSending} />
          <Albums albums={albums} />
          <About />
          <AiOracle />
          <Contact
            services={services.status === 'ready' ? services.data : null}
            selectedService={selectedService}
            serviceFocusRequest={serviceFocusRequest}
            onSelectService={setSelectedService}
            onSendingChange={setIsSending}
          />
        </main>
        <Footer sections={sections} />
      </div>
    </PlayerProvider>
  );
};

export default App;
