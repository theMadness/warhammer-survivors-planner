const positionPicker = (trigger, picker, positionInDocument = false) => {
  const viewportWidth =
    document.documentElement.clientWidth || window.innerWidth;
  const viewportHeight =
    document.documentElement.clientHeight || window.innerHeight;
  const triggerRect = trigger.getBoundingClientRect();

  if (viewportWidth < 1024) {
    picker.style.setProperty("--picker-dialog-left", "0px");
    const top = triggerRect.bottom + (positionInDocument ? window.scrollY : 0);
    picker.style.top = `calc(${top}px + var(--dialog-offset-block, 0px))`;
    if (positionInDocument) {
      picker.style.removeProperty("--picker-available-height");
    } else {
      picker.style.setProperty(
        "--picker-available-height",
        `${Math.max(0, viewportHeight - triggerRect.bottom)}px`,
      );
    }
    return;
  }

  const left = Math.max(0, Math.min(triggerRect.right, viewportWidth));
  picker.style.setProperty("--picker-dialog-left", `${left}px`);
  picker.style.removeProperty("top");
  picker.style.removeProperty("--picker-available-height");
};

export const createPickerController = ({
  trigger,
  picker,
  isOpen,
  onOpen,
  onClose,
  outsideBoundary = null,
  positionInDocument = false,
}) => {
  const position = () => {
    if (isOpen()) positionPicker(trigger, picker, positionInDocument);
  };

  trigger.addEventListener("click", () => {
    if (isOpen()) onClose();
    else onOpen();
  });

  document.addEventListener("keydown", (event) => {
    if (!isOpen() || event.key !== "Escape") return;
    event.preventDefault();
    onClose();
  });

  if (outsideBoundary) {
    document.addEventListener("mousedown", (event) => {
      if (isOpen() && !outsideBoundary.contains(event.target)) {
        onClose({ restoreFocus: false });
      }
    });
  }

  window.addEventListener("resize", position);
  window.addEventListener("scroll", position, true);

  return { position };
};
