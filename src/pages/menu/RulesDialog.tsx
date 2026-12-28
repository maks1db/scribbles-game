interface RulesDialogProps {
  open: boolean;
  onClose: () => void;
}

export function RulesDialog({ open, onClose }: RulesDialogProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        className="paper-modal rules-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rules-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button className="modal-close" aria-label="Закрыть правила" onClick={onClose}>
          ×
        </button>
        <span className="modal-kicker">Коротко о правилах</span>
        <h2 id="rules-title">Один отгадывает, остальные рисуют</h2>
        <ol className="rules-list">
          <li>Отгадывающий выбирает число от 1 до 7 и запускает раунд.</li>
          <li>
            Художники рисуют одновременно без букв, цифр и символов. Первый
            финишировавший получает фишку, второй — кубик. Втроём первый сразу берёт
            кубик.
          </li>
          <li>
            Специальная грань кубика останавливает всех. Рисунки раскрываются по порядку
            финиша, на каждый этап даётся одна догадка.
          </li>
          <li>
            Проверяющий художник решает, засчитать ли догадку. За верный ответ очко
            получает отгадывающий и авторы рисунков текущего этапа.
          </li>
        </ol>
        <button className="button button-primary" onClick={onClose}>
          Всё ясно
        </button>
      </section>
    </div>
  );
}
