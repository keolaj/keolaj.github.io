import { useCallback, useEffect, useState } from 'react';
import { HomePage } from './pages/HomePage';
import { YolahBoyPage } from './pages/YolahBoyPage';

function getRoute(): string {
	const hash = window.location.hash.replace(/^#/, '');
	if (!hash || hash === '/') return '/';
	return hash.startsWith('/') ? hash : `/${hash}`;
}

export default function App() {
	const [route, setRoute] = useState<string>(getRoute);

	useEffect(() => {
		const onHashChange = () => setRoute(getRoute());
		window.addEventListener('hashchange', onHashChange);
		return () => window.removeEventListener('hashchange', onHashChange);
	}, []);

	const navigate = useCallback((hash: string) => {
		window.location.hash = hash;
		setRoute(getRoute());
	}, []);

	if (route === '/yolahboy') {
		return <YolahBoyPage onNavigate={navigate} />;
	}

	return <HomePage onNavigate={navigate} />;
}
