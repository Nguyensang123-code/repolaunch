import './styles/studio.css';
import { mountStudioApp } from './ui/app';

const appRoot = document.getElementById('app');
if (appRoot) {
  mountStudioApp(appRoot);
}
