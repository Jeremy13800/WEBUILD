/**
 * Remonté à chaque navigation : la page se pose d'une marche (translation
 * seule, sans fondu, pour ne rien retarder à l'affichage). Les révélations au
 * défilement et le reste du mouvement relèvent du design system
 * (styles/system.css). Aucun contenu n'est masqué en attendant JavaScript.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
