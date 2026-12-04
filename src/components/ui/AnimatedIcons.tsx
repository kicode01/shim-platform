"use client";

import React from "react";
import { UseAnimIcon } from "@/components/ui/UseAnimIcon";
import activityAnim from "react-useanimations/lib/activity";
import alertTriangleAnim from "react-useanimations/lib/alertTriangle";
import awardAnim from "react-useanimations/lib/award";
import bookOpenAnim from "react-useanimations/lib/bookOpen";
import calendarAnim from "react-useanimations/lib/calendar";
import cameraAnim from "react-useanimations/lib/camera";
import checkBoxAnim from "react-useanimations/lib/checkBox";
import checkCircleAnim from "react-useanimations/lib/checkCircle";
import checkmarkAnim from "react-useanimations/lib/checkmark";
import copyAnim from "react-useanimations/lib/copy";
import downloadAnim from "react-useanimations/lib/download";
import editAnim from "react-useanimations/lib/edit";
import externalLinkAnim from "react-useanimations/lib/externalLink";
import fileTextAnim from "react-useanimations/lib/fileText";
import layoutAnim from "react-useanimations/lib/layout";
import lifeBuoyAnim from "react-useanimations/lib/lifeBuoy";
import loading2Anim from "react-useanimations/lib/loading2";
import lockAnim from "react-useanimations/lib/lock";
import logInAnim from "react-useanimations/lib/logIn";
import logOutAnim from "react-useanimations/lib/logOut";
import maximizeMinimize2Anim from "react-useanimations/lib/maximizeMinimize2";
import playPauseAnim from "react-useanimations/lib/playPause";
import printerAnim from "react-useanimations/lib/printer";
import refresh2Anim from "react-useanimations/lib/refresh2";
import saveAnim from "react-useanimations/lib/save";
import searchToXAnim from "react-useanimations/lib/searchToX";
import sendAnim from "react-useanimations/lib/send";
import settingsAnim from "react-useanimations/lib/settings";
import shareAnim from "react-useanimations/lib/share";
import shieldAnim from "react-useanimations/lib/shield";
import trash2Anim from "react-useanimations/lib/trash2";
import uploadCloudAnim from "react-useanimations/lib/uploadCloud";
import userPlusAnim from "react-useanimations/lib/userPlus";
import usersAnim from "react-useanimations/lib/users";
import visibility2Anim from "react-useanimations/lib/visibility2";

/**
 * Site-wide micro-animated icon library powered by official `react-useanimations`.
 * Automatically inherits `currentColor`, triggers on parent button/link hover,
 * pauses offscreen loops via IntersectionObserver, and obeys `prefers-reduced-motion`.
 */

type BaseIconProps = {
  size?: number;
  className?: string;
  knockoutColor?: string;
};

export function AnimatedCopyIcon({
  copied,
  size = 16,
  className = "",
  knockoutColor,
}: BaseIconProps & { copied: boolean }) {
  if (copied) {
    return (
      <UseAnimIcon
        key="ua-copied"
        animation={checkmarkAnim}
        size={size + 2}
        interaction="loop"
        loop={false}
        autoplay
        speed={1.3}
        className={`text-emerald-600 ${className}`}
        knockoutColor={knockoutColor}
        triggerOnParentHover={false}
      />
    );
  }
  return (
    <UseAnimIcon
      key="ua-copy"
      animation={copyAnim}
      size={size + 2}
      interaction="hover"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedEyeIcon({
  visible,
  size = 18,
  className = "",
  knockoutColor = "#F8F5F1",
}: BaseIconProps & { visible: boolean }) {
  return (
    <UseAnimIcon
      animation={visibility2Anim}
      size={size + 2}
      interaction="click-toggle"
      active={visible}
      speed={1.4}
      className={className}
      knockoutColor={knockoutColor}
      triggerOnParentHover={false}
    />
  );
}

export function AnimatedTrashIcon({
  size = 16,
  className = "",
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={trash2Anim}
      size={size + 2}
      interaction="hover"
      speed={1.2}
      className={className}
    />
  );
}

export function AnimatedDownloadIcon({
  size = 16,
  loading = false,
  className = "",
  knockoutColor,
}: BaseIconProps & { loading?: boolean }) {
  if (loading) {
    return (
      <UseAnimIcon
        animation={loading2Anim}
        size={size + 2}
        interaction="loop"
        loop
        autoplay
        speed={1.2}
        className={className}
        triggerOnParentHover={false}
      />
    );
  }
  return (
    <UseAnimIcon
      animation={downloadAnim}
      size={size + 2}
      interaction="hover-replay"
      speed={1.25}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedSendIcon({
  size = 16,
  sending = false,
  className = "",
  knockoutColor,
}: BaseIconProps & { sending?: boolean }) {
  if (sending) {
    return (
      <UseAnimIcon
        animation={loading2Anim}
        size={size + 2}
        interaction="loop"
        loop
        autoplay
        speed={1.2}
        className={className}
        triggerOnParentHover={false}
      />
    );
  }
  return (
    <UseAnimIcon
      animation={sendAnim}
      size={size + 2}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedRefreshIcon({
  size = 16,
  spinning = false,
  className = "",
}: BaseIconProps & { spinning?: boolean }) {
  return (
    <UseAnimIcon
      animation={refresh2Anim}
      size={size + 2}
      interaction={spinning ? "loop" : "hover-replay"}
      loop={spinning}
      autoplay={spinning}
      speed={1.25}
      className={className}
    />
  );
}

export function AnimatedCheckBadge({
  size = 36,
  className = "",
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={checkCircleAnim}
      size={size}
      interaction="loop"
      loop={false}
      autoplay
      speed={1.1}
      className={className}
      triggerOnParentHover={false}
    />
  );
}

export function AnimatedLoaderIcon({
  size = 18,
  className = "",
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={loading2Anim}
      size={size}
      interaction="loop"
      loop
      autoplay
      speed={1.15}
      className={className}
      triggerOnParentHover={false}
    />
  );
}

export function AnimatedHelpIcon({
  size = 18,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={lifeBuoyAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedAlertIcon({
  size = 20,
  className = "",
  loop = true,
}: BaseIconProps & { loop?: boolean }) {
  return (
    <UseAnimIcon
      animation={alertTriangleAnim}
      size={size}
      interaction={loop ? "loop" : "hover-replay"}
      loop={loop}
      autoplay={loop}
      speed={0.9}
      className={className}
      triggerOnParentHover={!loop}
    />
  );
}

export function AnimatedPlayPauseIcon({
  paused,
  size = 16,
  className = "",
}: BaseIconProps & { paused: boolean }) {
  return (
    <UseAnimIcon
      animation={playPauseAnim}
      size={size}
      interaction="click-toggle"
      active={paused}
      speed={1.5}
      className={className}
      triggerOnParentHover={false}
    />
  );
}

export function AnimatedFullscreenIcon({
  isFullscreen,
  size = 16,
  className = "",
}: BaseIconProps & { isFullscreen: boolean }) {
  return (
    <UseAnimIcon
      animation={maximizeMinimize2Anim}
      size={size}
      interaction="click-toggle"
      active={isFullscreen}
      speed={1.4}
      className={className}
      triggerOnParentHover={false}
    />
  );
}

export function AnimatedUploadIcon({
  size = 20,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={uploadCloudAnim}
      size={size}
      interaction="hover-replay"
      speed={1.15}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedSettingsIcon({
  size = 18,
  className = "",
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={settingsAnim}
      size={size}
      interaction="hover"
      speed={1.15}
      className={className}
    />
  );
}

export function AnimatedCalendarIcon({
  size = 18,
  className = "",
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={calendarAnim}
      size={size}
      interaction="hover"
      speed={1.2}
      className={className}
    />
  );
}

export function AnimatedUsersIcon({
  size = 18,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={usersAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedBookIcon({
  size = 18,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={bookOpenAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedActivityIcon({
  size = 18,
  className = "",
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={activityAnim}
      size={size}
      interaction="hover-loop"
      speed={1.1}
      className={className}
    />
  );
}

export function AnimatedLayoutIcon({
  size = 18,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={layoutAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedAwardIcon({
  size = 18,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={awardAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedFileTextIcon({
  size = 18,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={fileTextAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedShieldIcon({
  size = 18,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={shieldAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedLogOutIcon({
  size = 18,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={logOutAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedLogInIcon({
  size = 18,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={logInAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedUserPlusIcon({
  size = 18,
  className = "",
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={userPlusAnim}
      size={size}
      interaction="hover"
      speed={1.2}
      className={className}
    />
  );
}

export function AnimatedSaveIcon({
  size = 17,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={saveAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedPrinterIcon({
  size = 16,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={printerAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedEditIcon({
  size = 16,
  className = "",
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={editAnim}
      size={size}
      interaction="hover"
      speed={1.2}
      className={className}
    />
  );
}

export function AnimatedCameraIcon({
  size = 18,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={cameraAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedShareIcon({
  size = 15,
  className = "",
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={shareAnim}
      size={size}
      interaction="hover"
      speed={1.2}
      className={className}
    />
  );
}

export function AnimatedExternalLinkIcon({
  size = 15,
  className = "",
  knockoutColor,
}: BaseIconProps) {
  return (
    <UseAnimIcon
      animation={externalLinkAnim}
      size={size}
      interaction="hover-replay"
      speed={1.2}
      className={className}
      knockoutColor={knockoutColor}
    />
  );
}

export function AnimatedLockIcon({
  locked,
  size = 15,
  className = "",
}: BaseIconProps & { locked: boolean }) {
  return (
    <UseAnimIcon
      animation={lockAnim}
      size={size}
      interaction="click-toggle"
      active={locked}
      speed={1.35}
      className={className}
      triggerOnParentHover={false}
    />
  );
}

export function AnimatedSearchToXIcon({
  active,
  size = 18,
  className = "",
}: BaseIconProps & { active: boolean }) {
  return (
    <UseAnimIcon
      animation={searchToXAnim}
      size={size}
      interaction="click-toggle"
      active={active}
      speed={1.5}
      className={className}
      triggerOnParentHover={false}
    />
  );
}

export function AnimatedCheckBoxIcon({
  checked,
  size = 20,
  className = "",
}: BaseIconProps & { checked: boolean }) {
  return (
    <UseAnimIcon
      animation={checkBoxAnim}
      size={size}
      interaction="click-toggle"
      active={checked}
      speed={1.5}
      className={className}
      triggerOnParentHover={false}
    />
  );
}
