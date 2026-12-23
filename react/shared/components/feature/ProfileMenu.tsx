import { useState } from "react";

import {
  ActionIcon,
  Avatar,
  Center,
  FocusTrap,
  Group,
  Menu,
  Modal,
  Text,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconFaceId,
  IconLockPassword,
  IconLogout,
  IconSelector,
} from "@tabler/icons-react";

import { useAuthStore } from "@features/Auth/store";

import AccountInformation from "@shared/components/common/AccountInformation";
import ModalTitle from "@shared/components/common/ModalTitle";
import ChangePasswordForm from "@shared/components/feature/ChangePasswordForm";
import FaceRecognitionModal from "@shared/components/feature/FaceRecognitionModal";

type ProfileMenuProps = {
  mini?: boolean;
};

const ProfileMenu = ({ mini = false }: ProfileMenuProps) => {
  const { user, logout } = useAuthStore();

  const [showModalAccountInfo, setShowModalAccountInfo] = useDisclosure(false);
  const [showPasswordChangeModal, setShowPasswordChangeModal] =
    useDisclosure(false);
  const [showFaceRecognitionModal, setShowFaceRecognitionModal] =
    useDisclosure(false);

  const [opened, setOpened] = useState(false);

  return (
    <>
      <Menu
        opened={opened}
        onOpen={() => setOpened(true)}
        onClose={() => setOpened(false)}
        position={mini ? "right-start" : "top"}
        shadow="lg"
        width={250}
        withArrow
      >
        <Menu.Target>
          {mini ? (
            <Center>
              <ActionIcon
                variant="transparent"
                size="xl"
                radius="xl"
                onClick={() => setOpened((o) => !o)}
              >
                <Avatar name={user?.username} color="initials" radius="xl" />
              </ActionIcon>
            </Center>
          ) : (
            <Group
              justify="space-between"
              onClick={() => setOpened((o) => !o)}
              style={{ width: "100%" }}
            >
              <div className="flex gap-3 items-center flex-1 min-w-0">
                <Avatar name={user?.username} color="initials" radius="xl" />

                <div className="flex flex-col min-w-0">
                  <Text fw={500} size="sm" lineClamp={1}>
                    {user?.username}
                  </Text>

                  <Text size="xs" c="dimmed" lineClamp={1}>
                    {user?.userEmail}
                  </Text>
                </div>
              </div>

              <IconSelector
                size={14}
                style={{
                  transform: opened ? "rotate(180deg)" : undefined,
                  transition: "transform .2s",
                }}
              />
            </Group>
          )}
        </Menu.Target>

        <Menu.Dropdown className="mt-0.5">
          {/* <Menu.Item leftSection={<IconUser size={16} />} onClick={setShowModalAccountInfo.open}>
                        Account Information
                    </Menu.Item> */}

          <Menu.Item
            leftSection={<IconLockPassword size={16} />}
            onClick={setShowPasswordChangeModal.open}
          >
            Change Password
          </Menu.Item>

          {__ENABLE_FR__ && (
            <Menu.Item
              leftSection={<IconFaceId size={16} />}
              onClick={setShowFaceRecognitionModal.open}
            >
              Face Recognition
            </Menu.Item>
          )}

          <Menu.Divider />

          <Menu.Item
            leftSection={<IconLogout size={16} />}
            color="red"
            onClick={logout}
          >
            Logout
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>

      <Modal
        title={null}
        opened={showModalAccountInfo}
        onClose={setShowModalAccountInfo.close}
        withCloseButton={false}
        centered
        size={600}
      >
        <AccountInformation />
      </Modal>

      <Modal
        title={<ModalTitle title="Change Password" />}
        opened={showPasswordChangeModal}
        onClose={setShowPasswordChangeModal.close}
        withCloseButton={false}
        centered
      >
        <FocusTrap.InitialFocus />
        <ChangePasswordForm onClose={setShowPasswordChangeModal.close} />
      </Modal>

      {__ENABLE_FR__ && (
        <FaceRecognitionModal
          opened={showFaceRecognitionModal}
          onClose={setShowFaceRecognitionModal.close}
        />
      )}
    </>
  );
};

export default ProfileMenu;
