import { ActionIcon, Button, Menu } from "@mantine/core";
import { IconArrowsMove, IconDotsVertical, IconLayoutKanban, IconPencil, IconTrash } from "@tabler/icons-react";
import combineClasses from "clsx";

import { useEditMode } from "@homarr/boards/edit-mode";
import { useModalAction } from "@homarr/modals";
import { useI18n } from "@homarr/translation/client";
import { InlineConfirmMenuItem } from "@homarr/ui";

import type { ContainerSectionItem } from "~/app/[locale]/boards/_types";
import { useOpenItemMoveModal } from "../../items/item-move-modal";
import { useContainerActions } from "./container-actions";
import { ContainerEditModal } from "./container-edit-modal";
import classes from "./container-menu.module.css";

interface ContainerEditBarProps {
  section: ContainerSectionItem;
  /**
   * "border" sits on the card's top edge like a legend, clear of the widgets inside; "header" sits
   * inside a labeled container's header, which already shows the title.
   */
  placement: "border" | "header";
}

/**
 * Edit-mode controls for a container: its name and a visible Edit button, with move/resize and
 * remove behind a menu. Lives on the container's edge rather than a corner so a widget filling the
 * container can't cover it.
 */
export const BoardContainerEditBar = ({ section, placement }: ContainerEditBarProps) => {
  const tContainer = useI18n("section.container");
  const tItem = useI18n("item");
  const { openModal } = useModalAction(ContainerEditModal);
  const openMoveModal = useOpenItemMoveModal();
  const { updateContainer, removeContainer } = useContainerActions();
  const [isEditMode] = useEditMode();

  if (!isEditMode) return null;

  const label = section.options.title.trim() || tContainer("untitled");

  const openEditModal = () => {
    openModal({
      sectionId: section.id,
      value: section.options,
      onSuccessfulEdit: (newOptions) => updateContainer({ containerId: section.id, newOptions }),
    });
  };

  return (
    <div
      className={combineClasses(classes.anchor, placement === "header" ? classes.headerAnchor : classes.borderAnchor)}
    >
      <div className={classes.bar} data-board-container-edit-bar data-grid-no-drag>
        {placement === "border" && (
          <div className={classes.name} title={label}>
            <IconLayoutKanban size="var(--mantine-font-size-sm)" stroke={1.75} className={classes.nameIcon} />
            <span className={classes.nameText}>{label}</span>
          </div>
        )}
        <Button
          size="compact-xs"
          variant="light"
          leftSection={<IconPencil size="var(--mantine-font-size-xs)" />}
          className={classes.editButton}
          onClick={openEditModal}
          aria-label={`${tContainer("editBar.edit")}: ${label}`}
        >
          {tContainer("editBar.edit")}
        </Button>
        <Menu withinPortal position="bottom-end">
          <Menu.Target>
            <ActionIcon
              variant="subtle"
              size={20}
              radius="sm"
              className={classes.moreButton}
              aria-label={tContainer("editBar.more", { name: label })}
            >
              <IconDotsVertical size="var(--mantine-font-size-sm)" />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown miw={128}>
            <Menu.Item
              leftSection={<IconArrowsMove size={16} />}
              onClick={() => openMoveModal({ entry: section, sourceSectionId: section.parentSectionId })}
            >
              {tItem("action.moveResize")}
            </Menu.Item>
            <Menu.Divider />
            <InlineConfirmMenuItem
              color="red"
              confirmLabel={tContainer("remove.message")}
              leftSection={<IconTrash size={16} />}
              onConfirm={() => removeContainer({ id: section.id })}
            >
              {tContainer("action.remove")}
            </InlineConfirmMenuItem>
          </Menu.Dropdown>
        </Menu>
      </div>
    </div>
  );
};
