import { text } from './strings';

type Props = {
  /** Whether a dialog over the binder leaves the brand out of reach, as it does the binder. */
  inert: boolean;
  onHome: () => void;
};

/** The app's band in an open binder: the mark and name are one button that goes home to the shelf. */
export function HomeBrand({ inert, onHome }: Props) {
  return (
    <header className="app-bar" inert={inert}>
      <div className="app-identity">
        <h1>
          <button
            type="button"
            className="control app-home"
            title={text.shelf.back}
            onClick={onHome}
          >
            <span className="app-mark" aria-hidden="true" />
            <span>{text.app.title}</span>
          </button>
        </h1>
      </div>
    </header>
  );
}
