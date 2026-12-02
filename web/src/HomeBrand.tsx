import { text } from './strings';

type Props = {
  onHome: () => void;
  /** Classes from the head that places the brand. */
  className?: string;
  /** Classes from the head for the app's name, which it may show or hide. */
  nameClassName?: string;
};

/** The app's mark and name in an open binder: one button, small, that goes home to the shelf. */
export function HomeBrand({ onHome, className, nameClassName }: Props) {
  return (
    <div className={className ? `app-identity ${className}` : 'app-identity'}>
      <h1>
        <button type="button" className="control app-home" title={text.shelf.back} onClick={onHome}>
          <span className="app-mark" aria-hidden="true" />
          <span className={nameClassName}>{text.app.title}</span>
        </button>
      </h1>
    </div>
  );
}
