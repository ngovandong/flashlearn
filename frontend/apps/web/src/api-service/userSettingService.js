import BaseService from "./baseService";

class UserSettingService extends BaseService {
  constructor() {
    super("users");
  }

  getSettings = () => {
    return this.request.get(this.action("my_settings"));
  };

  updateSettings = (data) => {
    return this.request.patch(this.action("my_settings"), data);
  };

  // Admin-only: queue a background job applying this appearance to every user.
  applyThemeToAllUsers = (theme) => {
    return this.request.post(this.action("apply_theme_to_all_users"), theme);
  };

  getLearningStreak = () => {
    return this.request.get(this.action("learning_streak"));
  };

  recordStudyActivity = () => {
    return this.request.post(this.action("record_study"));
  };
}

export const userSettingService = new UserSettingService();
